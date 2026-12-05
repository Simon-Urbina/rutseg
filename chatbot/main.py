from contextlib import asynccontextmanager
from fastapi import FastAPI, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import StreamingResponse
from pydantic import BaseModel
from slowapi import Limiter, _rate_limit_exceeded_handler
from slowapi.errors import RateLimitExceeded
from slowapi.util import get_remote_address
import asyncio
import json
import logging
import time

from config import client, MODEL
from prompts import build_system_prompt, sanitize_context
from tutor_guard import guard_stream
from retriever import build_query, retriever
from catalog import start_refresh_loop, get_refresh_status
from analyst import ANALYST_TEMPERATURE, MAX_QUESTION, build_analyst_messages, check_secret, sanitize_analyst_context
import os
from fastapi import Header
from fastapi.responses import JSONResponse

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)


def get_client_ip(request: Request) -> str:
    # Railway proxea este servicio igual que el backend — la IP del socket
    # crudo (request.client.host, lo que usa get_remote_address por defecto)
    # sería siempre la del proxy de Railway, no la del cliente real.
    # X-Real-IP es el encabezado que Railway recomienda para limitar por IP: su
    # proxy lo sobrescribe siempre, así que el cliente no puede inventarlo.
    # X-Forwarded-For queda solo de respaldo (por ejemplo, otro proxy en local).
    real = (request.headers.get("x-real-ip") or "").strip()
    if real:
        return real
    forwarded = request.headers.get("x-forwarded-for")
    if forwarded:
        return forwarded.split(",")[0].strip()
    return get_remote_address(request)


# Límite generoso a propósito: pensado para que una demo en vivo frente a un
# grupo grande (ej. una charla/congreso) donde muchas personas comparten la
# misma red — y por lo tanto la misma IP pública tras el NAT del router — no
# se vea bloqueada entre sí. Sigue acotando un abuso automatizado real (un
# script pegándole al endpoint sin parar agotaría 300 peticiones en minutos).
limiter = Limiter(key_func=get_client_ip)


@asynccontextmanager
async def lifespan(app: FastAPI):
    # El catálogo de cursos se refresca en background (ver catalog.py) para que Uchi
    # no dependa de editar prompts.py a mano cada vez que se publica
    # un curso nuevo. El primer fetch ocurre aquí mismo al arrancar; si falla, el
    # servidor sigue arrancando igual con el catálogo de respaldo.
    task = asyncio.create_task(start_refresh_loop())
    yield
    task.cancel()


# Sin /docs, /redoc ni /openapi.json: no hace falta mostrarle a cualquiera los endpoints (incluido el del analista).
app = FastAPI(title="Uchi – RutSeg AI Assistant", lifespan=lifespan, docs_url=None, redoc_url=None, openapi_url=None)

app.state.limiter = limiter
app.add_exception_handler(RateLimitExceeded, _rate_limit_exceeded_handler)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["POST", "OPTIONS"],
    allow_headers=["*"],
)

MAX_HISTORY = 20


class Message(BaseModel):
    role: str
    content: str


class ChatRequest(BaseModel):
    messages: list[Message]
    context: dict = {}


async def _model_chunks(messages: list[dict], temperature: float):
    t0 = time.time()
    logger.info(f"[Uchi] Solicitando a {MODEL}...")
    stream = await client.chat.completions.create(
        model=MODEL,
        messages=messages,
        temperature=temperature,
        stream=True,
    )
    first = True
    async for chunk in stream:
        delta = chunk.choices[0].delta.content
        if delta:
            if first:
                logger.info(f"[Uchi] Primer token en {time.time() - t0:.1f}s")
                first = False
            yield delta
    logger.info(f"[Uchi] Stream completo en {time.time() - t0:.1f}s total")


# Si el modelo falla a mitad de la respuesta (límite de uso de Groq, caída…), los encabezados ya
# salieron: en vez de cortar la conexión, se avisa con un evento de error y se cierra bien.
MODEL_BUSY = "Uchi no pudo responder ahora: puede haber mucha gente preguntando a la vez. Inténtalo de nuevo en un momento."


async def _sse(chunks):
    try:
        async for text in chunks:
            yield f"data: {json.dumps({'chunk': text})}\n\n"
    except Exception as e:  # noqa: BLE001 — cualquier falla del modelo se le cuenta al usuario igual
        logger.warning(f"[Uchi] El modelo falló a mitad de la respuesta: {type(e).__name__}")
        yield f"data: {json.dumps({'error': MODEL_BUSY})}\n\n"
    yield "data: [DONE]\n\n"


async def stream_response(messages: list[dict], tutor_mode: bool = False, questions: list[dict] | None = None):
    # En un lab (modo tutor): menos creatividad y la red de seguridad anti-respuestas,
    # que también revisa si nombra una opción de las preguntas del lab.
    chunks = _model_chunks(messages, temperature=0.4 if tutor_mode else 0.7)
    if tutor_mode:
        chunks = guard_stream(chunks, questions)
    async for event in _sse(chunks):
        yield event


@app.post("/chat/stream")
@limiter.limit("300/10minutes")
async def chat_stream(request: Request, req: ChatRequest):
    history = req.messages[-MAX_HISTORY:]

    context = sanitize_context(req.context)

    # Recuperar de la base de conocimiento con la última pregunta (y la anterior, si es muy corta).
    # En el registro solo quedan los ids de lo recuperado, nunca el texto del estudiante.
    query = build_query([m.content[:1000] for m in history if m.role == "user"])
    relevant_docs = retriever.retrieve(query, course_slug=context.get("courseSlug"))
    if relevant_docs:
        logger.info(f"[RAG] {len(relevant_docs)} documento(s): {', '.join(d['id'] for d in relevant_docs)}")

    system_prompt = build_system_prompt(context, relevant_docs)
    messages = [{"role": "system", "content": system_prompt}]
    messages += [{"role": m.role, "content": m.content} for m in history]

    return StreamingResponse(
        stream_response(messages, tutor_mode=context["page"] == "lab", questions=context.get("questions")),
        media_type="text/event-stream",
        headers={
            "Cache-Control": "no-cache",
            "X-Accel-Buffering": "no",
        },
    )


class AnalystRequest(BaseModel):
    question: str
    history: list[Message] = []
    context: dict = {}


async def stream_analyst(messages: list[dict]):
    async for event in _sse(_model_chunks(messages, temperature=ANALYST_TEMPERATURE)):
        yield event


@app.post("/admin/analyst/stream")
@limiter.limit("60/hour")
async def analyst_stream(request: Request, req: AnalystRequest, x_analyst_secret: str | None = Header(default=None)):
    """§6: Uchi analista. Solo lo llama el backend (secreto compartido); recibe cifras agregadas."""
    status = check_secret(x_analyst_secret, os.getenv("ANALYST_SECRET", ""))
    if status != 200:
        return JSONResponse({"error": "No autorizado." if status == 401 else "Uchi analista no está configurado."}, status_code=status)
    question = req.question.strip()
    if not question or len(question) > MAX_QUESTION:
        return JSONResponse({"error": "Escribe una pregunta de hasta 500 caracteres."}, status_code=400)
    # En el registro no queda el texto de la pregunta.
    logger.info("[Analista] pregunta recibida")
    messages = build_analyst_messages(question, [m.model_dump() for m in req.history], sanitize_analyst_context(req.context))
    return StreamingResponse(stream_analyst(messages), media_type="text/event-stream",
                             headers={"Cache-Control": "no-cache", "X-Accel-Buffering": "no"})


@app.get("/health")
async def health():
    return {"status": "ok", "model": MODEL, "catalog": get_refresh_status()}
