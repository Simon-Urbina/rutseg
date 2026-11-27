"""Red de seguridad para el modo tutor de Uchi.

El prompt ya le prohíbe a Uchi dar respuestas del quiz. Esto es la segunda capa:
si aun así el modelo empieza a escribir "la respuesta correcta es…", el stream se
corta ANTES de enviar esa parte y se reemplaza por una invitación a seguir con pistas.

Para poder cortar a tiempo, el texto se envía con un pequeño retraso (HOLDBACK
caracteres): siempre se retienen los últimos caracteres hasta saber que no forman
parte de una frase prohibida.
"""
import re
from typing import AsyncIterator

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


def find_violation(text: str) -> int | None:
    """Posición donde empieza la primera frase prohibida, o None."""
    m = _FORBIDDEN_RE.search(text)
    return m.start() if m else None


async def guard_stream(chunks: AsyncIterator[str]) -> AsyncIterator[str]:
    """Reenvía los fragmentos del modelo, cortando si aparece una frase prohibida."""
    full = ""
    sent = 0
    async for chunk in chunks:
        full += chunk
        cut = find_violation(full)
        if cut is not None:
            if cut > sent:
                yield full[sent:cut]
            yield REPLACEMENT
            return
        safe_until = max(sent, len(full) - HOLDBACK)
        if safe_until > sent:
            yield full[sent:safe_until]
            sent = safe_until
    if len(full) > sent:
        yield full[sent:]
