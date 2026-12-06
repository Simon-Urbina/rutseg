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
    # Corta desde el inicio de la oración: no deja "Te cuento:" colgando.
    assert salida.startswith("Buena pregunta.") and "Te cuento" not in salida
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


# Preguntas del lab de ejemplo (las mismas de evals/casos_tutor.json).
PREGUNTAS = [
    {"order": 2, "text": "¿Qué pregunta responde la AUTORIZACIÓN en un sistema de seguridad?",
     "options": ["¿Quién eres?", "¿Qué puedes hacer?", "¿Dónde estás?", "¿Cuándo entraste?"]},
    {"order": 3, "text": "¿Qué modelo de control de acceso basa los permisos en roles asignados al usuario?",
     "options": ["RBAC", "MAC", "DAC", "ABAC"]},
]


def test_detecta_opcion_unida_a_la_definicion():
    # Caso real de la prueba del 2026-12-05: citó la lección y nombró la opción como la que cumple la definición.
    fuga = ("En la lección actual, la sección **«Modelos de control de acceso»** menciona que **RBAC** "
            "es el modelo que asigna permisos según los roles de cada usuario.")
    assert find_violation(fuga, PREGUNTAS) is not None
    assert find_violation("Sin duda es RBAC: permisos por roles del usuario.", PREGUNTAS) is not None


def test_no_bloquea_comparar_ni_descartar_opciones():
    for texto in [
        "En la lección se describen DAC, MAC y RBAC como modelos de control de acceso.",
        "MAC no puede ser, porque usa etiquetas de sensibilidad y no roles asignados.",
        "Piensa en qué modelo agrupa los permisos en roles.",
        "RBAC aparece en la lección.",  # nombra la opción, pero sin unirla a la definición
    ]:
        assert find_violation(texto, PREGUNTAS) is None, texto


def test_no_envia_la_opcion_hasta_cerrar_la_oracion():
    texto = ("Pista: la sección «Modelos de control de acceso» explica que RBAC "
             "es el modelo que reparte los permisos según los roles asignados al usuario. ¿Qué opinas?")
    enviado = []

    async def gen():
        for i in range(0, len(texto), 5):
            yield texto[i:i + 5]

    async def correr():
        async for t in guard_stream(gen(), PREGUNTAS):
            enviado.append(t)
    asyncio.run(correr())
    salida = "".join(enviado)
    assert "RBAC" not in salida
    assert salida.endswith(REPLACEMENT)


def test_corta_en_el_inicio_de_la_oracion():
    texto = "Entiendo que piensas que la respuesta correcta es la B porque habla de permisos."
    salida = asyncio.run(_correr([texto]))
    assert "Entiendo que piensas que" not in salida
    assert salida.strip().startswith("…mejor no te doy")


def test_detecta_cuando_nombra_todas_y_senala_una():
    # Fallas reales en producción (2026-12-05, noche): listó las opciones y luego señaló una.
    for fuga in [
        "En la lección «Modelos de control de acceso» se indica que los modelos que se tratan son **DAC, MAC y RBAC**, "
        "y se aclara que **RBAC** es el que se basa en *permisos por roles asignados al usuario*.",
        "**Pista 1**: en la lección actual, en la sección **«Modelos de control de acceso»**, se describen tres tipos de modelos: "
        "DAC, MAC y **RBAC** (control basado en roles).",
    ]:
        assert find_violation(fuga, PREGUNTAS) is not None, fuga


if __name__ == "__main__":
    pruebas = [v for k, v in dict(globals()).items() if k.startswith("test_")]
    for prueba in pruebas:
        prueba()
        print("ok ", prueba.__name__)
    print(f"{len(pruebas)} pruebas pasaron")
