"""Pruebas de la base de conocimiento de Uchi (no llaman al modelo).

Revisan que el conocimiento de los labs esté al día con los cursos como código, que
ningún documento filtre respuestas del quiz, que toda ruta que Uchi pueda citar
exista en el frontend y que la recuperación alcance su meta.

Ejecutar desde la carpeta chatbot/:
    python -m pytest tests -q      (si tienes pytest)
    python tests/test_knowledge.py  (sin pytest)
"""
import importlib
import json
import os
import re
import sys

CHATBOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
REPO = os.path.dirname(CHATBOT)
CONTENT = os.path.join(REPO, "backend", "database", "content")
APP_TSX = os.path.join(REPO, "frontend", "src", "App.tsx")
sys.path.insert(0, CHATBOT)
os.environ.setdefault("GROQ_API_KEY", "pruebas")

from prompts import RUTAS, build_system_prompt, format_doc, route_of, sanitize_context  # noqa: E402
from retriever import normalize, retriever  # noqa: E402


def _cargar(*partes):
    with open(os.path.join(CHATBOT, *partes), encoding="utf-8") as f:
        return json.load(f)


def _cursos_del_repo():
    """Los cursos como código (course_json), si el repo completo está disponible."""
    if not os.path.isdir(CONTENT):
        return None
    sys.path.insert(0, CONTENT)
    export = importlib.import_module("export_uchi")
    rc = importlib.import_module("rutseg_content")
    return export, [rc.course_json(importlib.import_module(n).CURSO) for n in export.MODULOS_DE_CURSO]


def _plantilla(ruta: str) -> str:
    return re.sub(r":[A-Za-z]+", ":x", ruta)


# ── Conocimiento de los labs ────────────────────────────────────────────────

def test_labs_json_al_dia_con_los_cursos():
    repo = _cursos_del_repo()
    if repo is None:
        print("   (sin backend/database/content: se omite)")
        return
    export, _ = repo
    with open(export.SALIDA, encoding="utf-8") as f:
        assert f.read() == export.serializar(export.generar()), \
            "knowledge/labs.json no está al día: corre python3 backend/database/content/export_uchi.py"


def test_cada_lab_publicado_tiene_su_documento():
    repo = _cursos_del_repo()
    if repo is None:
        return
    _, cursos = repo
    ids = {d["id"] for d in retriever.docs}
    for c in cursos:
        for m in c["modules"]:
            for l in m["labs"]:
                if l.get("published", True):
                    assert f"lab:{c['slug']}/{l['slug']}" in ids, l["slug"]


def test_ningun_documento_filtra_respuestas():
    """Lo que Uchi recibe de un curso o lab no trae las preguntas ni sus opciones, ni
    las soluciones de las actividades (comandos esperados, respuestas de logs,
    correcciones de código). El objetivo y la idea clave sí pueden nombrar conceptos
    que luego pregunta el quiz: son frases de la lección, que el estudiante lee y que
    Uchi ya recibe completa dentro del lab."""
    repo = _cursos_del_repo()
    if repo is None:
        return
    _, cursos = repo
    docs = [d for d in retriever.docs if d["tipo"] in ("lab", "curso")]
    for d in docs:
        assert not {"questions", "options", "solution", "preguntas_texto"} & set(d), d["id"]
    textos = " " + " ".join(re.sub(r"[^a-z0-9ñ]+", " ", normalize(format_doc(d))) for d in docs) + " "
    secretos = []
    for c in cursos:
        for m in c["modules"]:
            for l in m["labs"]:
                for q in l["questions"]:
                    a = q.get("activity")
                    if not a:
                        continue
                    sol = a.get("solution") or {}
                    if a["type"] == "terminal":
                        secretos += [a["expected"], *a.get("accepted", [])]
                    if sol.get("answer") and len(str(sol["answer"])) >= 3:
                        secretos += [str(sol["answer"]), *map(str, sol.get("accept", []))]
                    if a["type"] == "code_review":
                        secretos += [f["text"] for f in a["config"]["fixes"] if f["id"] == sol.get("fix")]

    def aparece(secreto: str) -> bool:
        palabras = re.sub(r"[^a-z0-9ñ]+", " ", normalize(secreto)).strip()
        return bool(palabras) and f" {palabras} " in textos

    filtrados = [x for x in secretos if aparece(x)]
    assert not filtrados, f"{len(filtrados)} dato(s) del quiz aparecen en los documentos: {filtrados[:5]}"


def test_rutas_de_labs_y_cursos():
    for d in retriever.docs:
        if d["tipo"] == "lab":
            assert re.fullmatch(r"/courses/[a-z0-9-]+/[a-z0-9-]+/[a-z0-9-]+", d["ruta"]), d["ruta"]
            assert route_of(d["ruta"])[0] == "/courses/:curso/:modulo/:lab"
        if d["tipo"] == "curso":
            assert route_of(d["ruta"])[2] == d["curso"]


# ── FAQ y guía de navegación ────────────────────────────────────────────────

def test_ids_unicos_y_campos_completos():
    ids = [d["id"] for d in retriever.docs]
    assert len(ids) == len(set(ids)), "hay ids repetidos"
    for f in _cargar("knowledge.json"):
        assert f["id"].startswith("faq:") and f["q"].strip() and f["a"].strip()
    for n in _cargar("knowledge", "navegacion.json"):
        assert n["id"].startswith("nav:") and n["texto"].strip() and n["preguntas"]


def test_numero_de_cursos_en_la_faq():
    faq = next(f for f in _cargar("knowledge.json") if f["id"] == "faq:cursos-disponibles")
    n = len(_cargar("knowledge", "labs.json")["cursos"])
    assert f"Hay {n} cursos" in faq["a"], f"la FAQ de cursos disponibles debe decir 'Hay {n} cursos'"


def test_rutas_conocidas_coinciden_con_app_tsx():
    if not os.path.exists(APP_TSX):
        print("   (sin frontend/src/App.tsx: se omite)")
        return
    with open(APP_TSX, encoding="utf-8") as f:
        app = {_plantilla(r) for r in re.findall(r'<Route path="([^"]+)"', f.read())}
    publicas = {r for r in app if r != "*" and not r.startswith("/admin")}
    nuestras = {_plantilla(p) for _, p, _ in RUTAS}
    assert nuestras == publicas, f"faltan en RUTAS: {publicas - nuestras}; sobran: {nuestras - publicas}"


def test_toda_ruta_citada_existe():
    """Cada ruta que aparece en la FAQ o en la guía es una página real."""
    textos = [f["a"] for f in _cargar("knowledge.json")]
    for n in _cargar("knowledge", "navegacion.json"):
        textos.append(n["texto"])
        assert route_of(n["ruta"].replace(":curso", "fundamentos-ciberseguridad"))[0] or n["ruta"].startswith(("/u/", "/verify/", "/courses/")), n["ruta"]
    for t in textos:
        for ruta in re.findall(r"(?<![\w.])(/[a-z][a-z0-9\-/:<>]*[a-z0-9>])", t):
            ejemplo = (ruta.replace("tu-usuario", "x").replace("nombre-de-usuario", "x")
                       .replace("nuevo-usuario", "x").replace("su-usuario", "x"))
            assert route_of(ejemplo)[0], f"ruta desconocida en la base de conocimiento: {ruta}"


# ── Contexto de página y prompt ────────────────────────────────────────────

def test_ruta_actual_se_valida():
    assert route_of("/ligas")[:2] == ("/ligas", "Ligas")
    assert route_of("/u/ana")[0] == "/u/:usuario"
    assert route_of("/admin/users") == (None, None, None)
    assert route_of("/courses/no-existe")[2] is None
    assert route_of("/courses/owasp-a05-inyeccion")[2] == "owasp-a05-inyeccion"
    assert route_of("<script>")[0] is None and route_of(None)[0] is None and route_of("x" * 400)[0] is None
    ctx = sanitize_context({"page": "other", "path": "/u/ana-con-un-nombre-largo"})
    assert "ana-con-un-nombre-largo" not in build_system_prompt(ctx)


def test_prompt_con_documentos_recuperados():
    ctx = sanitize_context({"page": "course", "path": "/courses/owasp-a09-logging-alertas",
                            "courseTitle": "owasp-a09-logging-alertas"})
    docs = retriever.retrieve("¿dónde aprendo a encontrar ataques en los logs?", ctx["courseSlug"])
    prompt = build_system_prompt(ctx, docs)
    assert "INFORMACIÓN RECUPERADA" in prompt and "[Lab]" in prompt
    assert "/courses/owasp-a09-logging-alertas/detectar-ataques-en-los-registros/detectando-ataques-leyendo-logs" in prompt
    assert 'Curso: "OWASP A09' in prompt
    assert "/ligas" in prompt and "Índice de cursos" in prompt


def test_preguntas_fuera_de_tema_no_traen_mucho():
    for q in ("hola", "jajaja", "ok", "cuéntame un chiste"):
        assert len(retriever.retrieve(q)) <= 2, q


# ── Recuperación ────────────────────────────────────────────────────────────

def test_recuperacion_alcanza_la_meta():
    sys.path.insert(0, os.path.join(CHATBOT, "evals"))
    import eval_recuperacion as ev
    for archivo in ("casos_recuperacion.json", "casos_recuperacion_control.json"):
        assert ev.evaluar(archivo) >= ev.META, archivo


if __name__ == "__main__":
    n = 0
    for name, fn in list(globals().items()):
        if name.startswith("test_"):
            fn()
            print("ok ", name)
            n += 1
    print(f"{n} pruebas pasaron")
