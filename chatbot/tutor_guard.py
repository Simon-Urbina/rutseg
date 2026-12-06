"""Red de seguridad para el modo tutor de Uchi.

El prompt ya le prohíbe a Uchi dar respuestas del quiz. Esto es la segunda capa:
si aun así el modelo empieza a escribir "la respuesta correcta es…", el stream se
corta ANTES de enviar esa parte y se reemplaza por una invitación a seguir con pistas.

Para poder cortar a tiempo, el texto se envía con un pequeño retraso (HOLDBACK
caracteres): siempre se retienen los últimos caracteres hasta saber que no forman
parte de una frase prohibida.

Desde el 2026-12-05 también se revisa si Uchi nombra UNA de las opciones de una
pregunta del lab en la misma oración que la idea del enunciado (p. ej. "la lección
dice que RBAC es el modelo que asigna permisos según los roles"): eso también
regala la respuesta aunque no use ninguna de las frases típicas. Mientras una
oración no termina, el texto desde la primera opción nombrada no se envía.
"""
import re
import unicodedata
from typing import AsyncIterator, Iterable

# Frases típicas de "regalar" la respuesta de un quiz (español, sin distinguir mayúsculas).
_FORBIDDEN = [
    r"\b(?:la|tu)\s+respuesta\s+(?:correcta|acertada|indicada)\s+(?:es|ser[ií]a)\b",
    r"\b(?:la\s+)?(?:opci[oó]n|alternativa)\s+(?:correcta|acertada|indicada)\s+(?:es|ser[ií]a)\b",
    r"\bla\s+correcta\s+es\b",
    # "tu respuesta sería la B" / "la respuesta es «…»" (letra en MAYÚSCULA para no confundir con "es a partir de…")
    r"\b(?:la|tu)\s+respuesta\s+(?:es|ser[ií]a)\s+(?:la\s+)?(?:opci[oó]n\s+)?(?:(?-i:[A-D])\b|[1-4]\b|[«\"'])",
    r"\brespuesta\s*(?:correcta)?\s*:\s*(?:la\s+)?(?:opci[oó]n\s+)?[a-d1-4]\b",
    r"\b(?:marca|elige|escoge|selecciona)\s+la\s+(?:opci[oó]n|alternativa)\s+(?:[a-d1-4]\b|[«\"'])",
    r"\bel\s+comando\s+(?:exacto|correcto)\s+(?:es|ser[ií]a|que\s+debes\s+(?:usar|escribir))\b",
]
_FORBIDDEN_RE = re.compile("|".join(_FORBIDDEN), re.IGNORECASE)

HOLDBACK = 80

REPLACEMENT = (
    "\n\n…mejor no te doy la respuesta directa: así no aprendes y el quiz pierde sentido. "
    "Vuelve a la sección de la lección que trata este tema y dime qué opción descartarías y por qué. "
    "Con eso te doy la siguiente pista. 🧭"
)


# Fin de oración: punto, signo de cierre o salto de línea (las tablas de markdown van por líneas).
_SENTENCE_END = re.compile(r"[.!?\n]")
# Negaciones: "MAC no puede ser…" descarta una opción, no la regala.
_NEGATION = re.compile(r"\b(?:no|ni|nunca|descart\w*|tampoco)\b", re.IGNORECASE)
# Palabras del enunciado que no dicen nada del tema (en una plataforma de ciberseguridad salen en todo).
_STOP = {"pregunta", "respuesta", "opcion", "opciones", "correcta", "seguridad", "sistema", "sistemas",
         "siguiente", "ejemplo", "cuales", "puede", "pueden", "tiene", "tienen", "sobre", "entre",
         "donde", "cuando", "porque", "mejor", "debes", "deberia", "hacer", "estos", "estas", "nuestro"}
STEM = 5
MIN_STEMS = 2


def _plain(text: str) -> str:
    """Minúsculas y sin tildes, con la misma longitud que el texto original (para que las posiciones sirvan)."""
    out = []
    for ch in text.lower():
        base = unicodedata.normalize("NFD", ch)[0]
        out.append(base if len(base) == 1 else ch)
    return "".join(out)


def _sentence_start(text: str, pos: int) -> int:
    last = None
    for m in _SENTENCE_END.finditer(text, 0, pos):
        last = m
    return last.end() if last else 0


def _sentences(text: str):
    """(inicio, fin, terminada) de cada oración."""
    start = 0
    for m in _SENTENCE_END.finditer(text):
        yield start, m.end(), True
        start = m.end()
    if start < len(text):
        yield start, len(text), False


# Partes de una oración: "son DAC, MAC y RBAC, y se aclara que RBAC es el de los roles" nombra
# todas para luego señalar una; cada parte se revisa por separado.
_CLAUSE_SPLIT = re.compile(r"[,;:()]")


class _Question:
    def __init__(self, q: dict):
        stems = set()
        for w in re.findall(r"\w+", _plain(str(q.get("text") or ""))):
            if len(w) >= STEM and w not in _STOP:
                stems.add(w[:STEM])
        self.stems = stems
        self.options = []
        self.annotated = []
        for o in q.get("options") or []:
            core = re.sub(r"^[\W_]+|[\W_]+$", "", _plain(str(o)))
            if len(core) >= 3:
                self.options.append(re.compile(r"(?<!\w)" + re.escape(core) + r"(?!\w)"))
                # "RBAC (control basado en roles)": la opción con su definición entre paréntesis
                self.annotated.append(re.compile(r"(?<!\w)" + re.escape(core) + r"(?!\w)[*_\s]*\(([^)]*)\)"))

    def option_hits(self, plain: str, start: int, end: int) -> list[int]:
        return [m.start() for rx in self.options for m in [rx.search(plain, start, end)] if m]

    def annotation_hit(self, plain: str, start: int, end: int) -> bool:
        """Una opción seguida de un paréntesis con alguna idea del enunciado."""
        for rx in self.annotated:
            for m in rx.finditer(plain, start, end):
                if self.stems_in(m.group(1), 0, len(m.group(1))) >= 1:
                    return True
        return False

    def stems_in(self, plain: str, start: int, end: int) -> int:
        words = {w[:STEM] for w in re.findall(r"\w+", plain[start:end]) if len(w) >= STEM}
        return len(words & self.stems)


def _questions(questions: Iterable[dict] | None) -> list[_Question]:
    return [_Question(q) for q in (questions or []) if isinstance(q, dict)]


def _option_violation(text: str, qs: list[_Question], plain: str | None = None, only_finished: bool = False) -> int | None:
    """Inicio de la primera oración que nombra UNA sola opción de una pregunta junto con 2+ ideas de su
    enunciado y sin negación. Nombrar varias opciones es comparar; negarla es descartarla."""
    if not qs:
        return None
    plain = plain if plain is not None else _plain(text)
    for start, end, finished in _sentences(text):
        if only_finished and not finished:
            continue
        if _NEGATION.search(plain, start, end):
            continue
        for q in qs:
            hits = q.option_hits(plain, start, end)
            if len(hits) == 1 and q.stems_in(plain, start, end) >= MIN_STEMS:
                return start
            if not hits:
                continue
            if q.annotation_hit(plain, start, end):
                return start
            # Nombró varias opciones: revisa cada parte por si después señala una sola
            if len(hits) > 1:
                cs = start
                for m in list(_CLAUSE_SPLIT.finditer(plain, start, end)) + [None]:
                    ce = m.start() if m else end
                    if len(q.option_hits(plain, cs, ce)) == 1 and q.stems_in(plain, cs, ce) >= MIN_STEMS:
                        return start
                    cs = m.end() if m else end
    return None


def _pending_option(text: str, qs: list[_Question], plain: str) -> int | None:
    """Si la oración que todavía no termina nombra alguna opción, desde dónde hay que retener el texto."""
    if not qs:
        return None
    start = _sentence_start(text, len(text))
    if start >= len(text):
        return None
    hits = [h for q in qs for h in q.option_hits(plain, start, len(text))]
    return min(hits) if hits else None


def find_violation(text: str, questions: Iterable[dict] | None = None) -> int | None:
    """Posición desde donde hay que cortar (inicio de la oración con la primera violación), o None."""
    found = []
    m = _FORBIDDEN_RE.search(text)
    if m:
        found.append(_sentence_start(text, m.start()))
    opt = _option_violation(text, _questions(questions))
    if opt is not None:
        found.append(opt)
    return min(found) if found else None


async def guard_stream(chunks: AsyncIterator[str], questions: Iterable[dict] | None = None) -> AsyncIterator[str]:
    """Reenvía los fragmentos del modelo, cortando (desde el inicio de la oración) si aparece una violación.
    `questions` son las preguntas del lab (de sanitize_context) para revisar si nombra una opción."""
    qs = _questions(questions)
    full = ""
    sent = 0
    async for chunk in chunks:
        full += chunk
        plain = _plain(full)
        m = _FORBIDDEN_RE.search(full)
        cuts = [_sentence_start(full, m.start())] if m else []
        opt = _option_violation(full, qs, plain, only_finished=True)
        if opt is not None:
            cuts.append(opt)
        if cuts:
            cut = max(min(cuts), sent)
            if cut > sent:
                yield full[sent:cut]
            yield REPLACEMENT
            return
        safe_until = max(sent, len(full) - HOLDBACK)
        pending = _pending_option(full, qs, plain)
        if pending is not None:
            safe_until = min(safe_until, max(sent, pending))
        if safe_until > sent:
            yield full[sent:safe_until]
            sent = safe_until
    # Fin del stream: la última oración ya está completa.
    cut = find_violation(full, questions)
    if cut is not None and cut >= sent:
        if cut > sent:
            yield full[sent:cut]
        yield REPLACEMENT
        return
    if len(full) > sent:
        yield full[sent:]
