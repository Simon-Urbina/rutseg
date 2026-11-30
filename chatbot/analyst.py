"""Uchi analista (§6): responde preguntas del administrador sobre las analíticas de RutSeg.

Solo lo llama el backend (con un secreto compartido) y solo recibe cifras agregadas y las
lecturas automáticas del panel. Nunca recibe nombres, correos ni ids de usuarios: este
módulo además los descarta por lista blanca, por si llegaran.
"""
import hmac

ANALYST_TEMPERATURE = 0.3
MAX_READINGS = 15
MAX_TEXT = 400
MAX_HISTORY = 6
MAX_QUESTION = 500
PERIODS = ("semana", "mes", "todo")
AREAS = ("llegan", "vuelven", "terminan", "cuesta")


def check_secret(provided, expected) -> int:
    """200 si coincide; 401 si falta o no coincide; 503 si el servidor no tiene secreto configurado."""
    if not expected:
        return 503
    if not provided or not hmac.compare_digest(str(provided).encode(), str(expected).encode()):
        return 401
    return 200


def _text(v, n=MAX_TEXT) -> str:
    return v[:n] if isinstance(v, str) else ""


def _facts(v) -> dict:
    if not isinstance(v, dict):
        return {}
    out = {}
    for k, x in list(v.items())[:12]:
        if isinstance(k, str) and isinstance(x, (int, float, str)) and k not in ("username", "email", "userId"):
            out[k[:40]] = x if not isinstance(x, str) else x[:80]
    return out


def sanitize_analyst_context(raw) -> dict:
    raw = raw if isinstance(raw, dict) else {}
    period = raw.get("period") if raw.get("period") in PERIODS else "semana"
    readings = []
    for r in raw.get("readings") if isinstance(raw.get("readings"), list) else []:
        if not isinstance(r, dict):
            continue
        item = {"title": _text(r.get("title"), 160), "what": _text(r.get("what")), "facts": _facts(r.get("facts"))}
        if isinstance(r.get("lowData"), str):
            item["lowData"] = _text(r.get("lowData"), 200)
        readings.append(item)
        if len(readings) == MAX_READINGS:
            break
    tiles = []
    for t in raw.get("tiles") if isinstance(raw.get("tiles"), list) else []:
        if isinstance(t, dict) and t.get("area") in AREAS:
            tiles.append({"area": t["area"], "value": _text(t.get("value"), 20), "comparison": _text(t.get("comparison"), 80)})
    return {"period": period, "headline": _text(raw.get("headline"), 160), "readings": readings, "tiles": tiles}


PERIOD_TEXT = {"semana": "los últimos 7 días, comparados con los 7 anteriores",
               "mes": "los últimos 30 días, comparados con los 30 anteriores",
               "todo": "todo el tiempo, sin comparación"}


def build_analyst_prompt(ctx: dict) -> str:
    lineas = []
    for r in ctx["readings"]:
        cifras = ", ".join(f"{k}={v}" for k, v in r["facts"].items())
        extra = f" ({r['lowData']})" if r.get("lowData") else ""
        lineas.append(f"- {r['title']}: {r['what']}{extra} [cifras: {cifras}]")
    tiles = "\n".join(f"- {t['area']}: {t['value']} {t['comparison']}".rstrip() for t in ctx["tiles"])
    return (
        "Eres Uchi, el asistente de RutSeg, una plataforma colombiana para aprender ciberseguridad. "
        "Ahora hablas con el administrador, que quiere entender sus analíticas y decidir qué hacer.\n\n"
        "Reglas:\n"
        "1. Responde solo con las cifras que aparecen abajo. Si te piden un número que no está, di que no lo tienes "
        "y qué habría que medir para saberlo.\n"
        "2. Cuando una lectura dice que hay pocos datos, dilo y no saques conclusiones fuertes.\n"
        "3. Las causas son hipótesis: preséntalas como posibles, no como hechos, y propone cómo comprobarlas.\n"
        "4. Sugiere acciones concretas y pequeñas que el administrador pueda hacer en RutSeg.\n"
        "5. Español claro de Colombia, frases cortas, sin signos de exclamación. Máximo unas 150 palabras, "
        "salvo que te pidan más detalle.\n"
        "6. No hablas de personas concretas: solo tienes cifras agregadas.\n\n"
        f"Periodo: {PERIOD_TEXT[ctx['period']]}.\n"
        f"Lo más urgente: {ctx['headline'] or 'sin datos'}.\n\n"
        "Lecturas del panel:\n" + ("\n".join(lineas) or "- (no hay lecturas)") + "\n\n"
        "Cifras de las cuatro preguntas:\n" + (tiles or "- (sin cifras)")
    )


def build_analyst_messages(question: str, history, ctx: dict) -> list:
    msgs = [{"role": "system", "content": build_analyst_prompt(ctx)}]
    valid = [m for m in (history if isinstance(history, list) else [])
             if isinstance(m, dict) and m.get("role") in ("user", "assistant") and isinstance(m.get("content"), str)]
    msgs += [{"role": m["role"], "content": m["content"][:2000]} for m in valid[-MAX_HISTORY:]]
    msgs.append({"role": "user", "content": question[:MAX_QUESTION]})
    return msgs
