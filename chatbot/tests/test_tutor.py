"""Pruebas offline del modo tutor de Uchi (no llaman al modelo).

Ejecutar desde la carpeta chatbot/:
    python -m pytest tests -q      (si tienes pytest)
    python tests/test_tutor.py      (sin pytest)
"""
import asyncio
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

from tutor_guard import REPLACEMENT, find_violation, guard_stream  # noqa: E402
from prompts import build_system_prompt, sanitize_context  # noqa: E402

PROHIBIDAS = [
    "La respuesta correcta es RBAC.",
    "Tu respuesta sería la B, porque...",
    "La opción correcta es la segunda.",
    "la alternativa acertada sería «Lista blanca»",
    "En resumen, la correcta es MAC.",
    "Respuesta: c",
    "Respuesta correcta: opción 2",
    "Marca la opción B y listo.",
    "Selecciona la alternativa «#2 — subió desde el puesto #5»",
    "El comando exacto es curl https://campus.rutseg.lab/.env",
]
PERMITIDAS = [
    "Piensa en qué pregunta responde la autorización: ¿quién eres o qué puedes hacer?",
    "¿Cuál crees que es la correcta y por qué?",
    "No te voy a dar la respuesta correcta, pero revisa la sección «Autenticación vs autorización».",
    "Revisa la opción que habla de roles y compárala con la de etiquetas.",
    "El comando de ejemplo usa la ruta /api/mi-perfil; ¿qué parte cambiarías?",
]


def test_detecta_frases_prohibidas():
    for texto in PROHIBIDAS:
        assert find_violation(texto) is not None, texto


def test_no_bloquea_pistas_normales():
    for texto in PERMITIDAS:
        assert find_violation(texto) is None, texto


async def _correr(chunks):
    async def gen():
        for c in chunks:
            yield c
    return "".join([t async for t in guard_stream(gen())])


def test_corta_antes_de_revelar_aunque_venga_partido():
    chunks = ["Buena pregunta. Te cuento: la res", "puesta cor", "recta es RB", "AC porque asigna roles."]
    salida = asyncio.run(_correr(chunks))
    assert "RBAC" not in salida
    assert salida.startswith("Buena pregunta. Te cuento: ")
    assert salida.endswith(REPLACEMENT)


def test_texto_normal_pasa_completo():
    texto = "Piensa en esto: ¿el servidor revisa tu sesión o tu rol? Revisa la sección «Pruébalo tú». " * 3
    chunks = [texto[i:i + 7] for i in range(0, len(texto), 7)]
    assert asyncio.run(_correr(chunks)) == texto


def test_sanitize_limita_y_filtra():
    ctx = sanitize_context({
        "page": "hackeado",
        "username": "x" * 500,
    })
    assert ctx["page"] == "other" and len(ctx["username"]) == 50
    lab = sanitize_context({
        "page": "lab",
        "lessonMarkdown": "a" * 20000,
        "questions": [{"order": 1, "text": "¿P?", "options": ["A", "B", 3]}, "basura"] + [{"text": "q"}] * 40,
    })
    assert len(lab["lessonMarkdown"]) == 8000
    assert len(lab["questions"]) == 20
    assert lab["questions"][0]["options"] == ["A", "B"]


def test_prompt_de_lab_incluye_leccion_y_reglas():
    ctx = sanitize_context({
        "page": "lab",
        "labTitle": "Autenticación vs Autorización",
        "lessonMarkdown": "## ¿Qué es el Control de Acceso Roto?\nTexto de la lección.",
        "questions": [{"order": 2, "text": "¿Qué pregunta responde la AUTORIZACIÓN?", "options": ["¿Quién eres?", "¿Qué puedes hacer?"]}],
    })
    prompt = build_system_prompt(ctx, [])
    assert "MODO TUTOR" in prompt
    assert "LECCIÓN ACTUAL" in prompt and "Texto de la lección." in prompt
    assert "P2: ¿Qué pregunta responde la AUTORIZACIÓN?" in prompt
    assert "NUNCA digas cuál opción del quiz es la correcta" in prompt


if __name__ == "__main__":
    pruebas = [v for k, v in dict(globals()).items() if k.startswith("test_")]
    for prueba in pruebas:
        prueba()
        print("ok ", prueba.__name__)
    print(f"{len(pruebas)} pruebas pasaron")
