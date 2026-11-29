"""Recuperación de la base de conocimiento de Uchi.

Junta cuatro fuentes en un índice TF-IDF (por palabras y por fragmentos de letras):
  - faq:   preguntas frecuentes (knowledge.json, escritas a mano)
  - nav:   guía de navegación por páginas y tareas (knowledge/navegacion.json)
  - curso: un documento por curso      } generados desde los cursos como código
  - lab:   un documento por laboratorio } (knowledge/labs.json, export_uchi.py)

Los documentos de labs nunca traen preguntas, opciones ni soluciones.
"""
from __future__ import annotations

import json
import re
import unicodedata
from pathlib import Path

import numpy as np
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.metrics.pairwise import cosine_similarity

AQUI = Path(__file__).parent
FAQ_PATH = AQUI / "knowledge.json"
NAV_PATH = AQUI / "knowledge" / "navegacion.json"
LABS_PATH = AQUI / "knowledge" / "labs.json"

MIN_SCORE = 0.08
# Peso de las palabras frente a los fragmentos de 3 a 5 letras, que absorben
# plurales, conjugaciones y nombres parecidos ("subo"/"sube", "argon"/"Argon2id").
PESO_PALABRAS = 0.5
TOP_K = 6
MAX_POR_TIPO = {"lab": 3, "curso": 2, "faq": 3, "nav": 3}
# En la página de un curso o de un lab, sus propios labs pesan un poco más
REFUERZO_CURSO_ACTUAL = 1.25
# Si la pregunta habla de "curso" ("¿de qué va el curso de redes?"), las fichas de los
# cursos pesan un poco más: son largas y sin esto pierden contra FAQ cortas.
REFUERZO_PIDE_CURSO = 1.3
# Y la ficha del curso que la pregunta nombra por su título o su estándar ("redes",
# "pentesting", "A10") pesa más que las que solo comparten palabras sueltas.
REFUERZO_NOMBRE_CURSO = 1.5
# palabras que se repiten en varios títulos o son la etiqueta del curso: no lo distinguen
_PALABRAS_DE_TITULO_COMUNES = {"curso", "seguridad", "owasp", "top", "10", "2025", "fallo", "software", "dato",
                               "avanzado", "complementario", "punto", "partida"}

# Solo palabras vacías: las interrogativas (dónde, cómo, qué) se quedan porque
# ayudan a distinguir "¿dónde veo…?" (navegación) de "¿qué es…?" (concepto).
_VACIAS = {
    "a", "al", "algo", "con", "de", "del", "el", "en", "es", "esta", "este", "esto", "la", "las",
    "le", "lo", "los", "me", "mi", "mis", "o", "para", "por", "se", "si", "su", "sus", "te", "tu",
    "tus", "un", "una", "unos", "unas", "y", "ya", "yo", "hay", "ser", "son", "sobre",
}


def normalize(text: str) -> str:
    """Minúsculas y sin tildes: "qué" == "que", "Cómo" == "como"."""
    nfd = unicodedata.normalize("NFD", text.lower())
    return "".join(c for c in nfd if unicodedata.category(c) != "Mn")


def _raiz(token: str) -> str:
    """Singular aproximado, para que "insignias" encuentre "insignia" y "labs" a "lab"."""
    if len(token) > 4 and token.endswith("es") and token[-3] not in "aeiou":
        return token[:-2]
    if len(token) > 3 and token.endswith("s"):
        return token[:-1]
    return token


def analizar(text: str) -> list[str]:
    tokens = [_raiz(t) for t in re.findall(r"[a-z0-9ñ]+", normalize(text)) if t not in _VACIAS]
    return tokens + [f"{a} {b}" for a, b in zip(tokens, tokens[1:])]


def _cargar(path: Path):
    with open(path, encoding="utf-8") as f:
        return json.load(f)


def _doc_faq(item: dict) -> dict:
    return {"tipo": "faq", "id": item["id"], "q": item["q"], "a": item["a"],
            "_texto": f"{item['q']} {item['q']} {item['a']}"}


def _doc_nav(item: dict) -> dict:
    preguntas = " ".join(item.get("preguntas", []))
    return {"tipo": "nav", **item,
            "_texto": f"{item['titulo']} {item['titulo']} {preguntas} {preguntas} {item['texto']}"}


def _doc_curso(item: dict) -> dict:
    modulos = " ".join(f"{m['titulo']} {m['descripcion']} {' '.join(m['labs'])}" for m in item["modulos"])
    nombre = {t for t in analizar(f"{item['titulo']} {item['estandar']}") if " " not in t} - _PALABRAS_DE_TITULO_COMUNES
    return {"tipo": "curso", **item, "_nombre": nombre,
            "_texto": f"curso {item['titulo']} {item['titulo']} {item['estandar']} {item['descripcion']} {modulos}"}


def _doc_lab(item: dict) -> dict:
    temas = " ".join(item["temas"])
    terminos = " ".join(item.get("terminos", []))
    return {"tipo": "lab", **item,
            "_texto": (f"lab {item['titulo']} {item['titulo']} {temas} {temas} {terminos} {terminos} {item['objetivo']} "
                       f"{item['idea_clave']} {item['modulo_titulo']} {item['curso_titulo']} "
                       f"{' '.join(item['actividades'])}")}


class KnowledgeRetriever:
    def __init__(self):
        labs = _cargar(LABS_PATH)
        self.cursos: list[dict] = labs["cursos"]
        self.docs: list[dict] = (
            [_doc_faq(i) for i in _cargar(FAQ_PATH)]
            + [_doc_nav(i) for i in _cargar(NAV_PATH)]
            + [_doc_curso(i) for i in labs["cursos"]]
            + [_doc_lab(i) for i in labs["labs"]]
        )
        self.por_id = {d["id"]: d for d in self.docs}
        textos = [d["_texto"] for d in self.docs]
        self.vectorizer = TfidfVectorizer(analyzer=analizar, sublinear_tf=True)
        self.matrix = self.vectorizer.fit_transform(textos)
        self.char_vectorizer = TfidfVectorizer(analyzer="char_wb", ngram_range=(3, 5), sublinear_tf=True)
        self.char_matrix = self.char_vectorizer.fit_transform([normalize(t) for t in textos])

    def puntajes(self, query: str, course_slug: str | None = None) -> np.ndarray:
        palabras = cosine_similarity(self.vectorizer.transform([query]), self.matrix).flatten()
        fragmentos = cosine_similarity(self.char_vectorizer.transform([normalize(query)]), self.char_matrix).flatten()
        scores = PESO_PALABRAS * palabras + (1 - PESO_PALABRAS) * fragmentos
        tokens = set(analizar(query))
        for i, d in enumerate(self.docs):
            if d["tipo"] != "curso":
                continue
            if "curso" in tokens:
                scores[i] *= REFUERZO_PIDE_CURSO
            if tokens & d["_nombre"]:
                scores[i] *= REFUERZO_NOMBRE_CURSO
        if course_slug:
            for i, d in enumerate(self.docs):
                if d.get("curso") == course_slug and d["tipo"] in ("lab", "curso"):
                    scores[i] *= REFUERZO_CURSO_ACTUAL
        return scores

    def retrieve(self, query: str, course_slug: str | None = None) -> list[dict]:
        """Los documentos más relevantes (hasta TOP_K), sin pasarse del máximo por tipo."""
        if not query.strip():
            return []
        scores = self.puntajes(query, course_slug)
        elegidos, por_tipo = [], {}
        for i in np.argsort(scores)[::-1]:
            if scores[i] < MIN_SCORE or len(elegidos) >= TOP_K:
                break
            d = self.docs[i]
            if por_tipo.get(d["tipo"], 0) >= MAX_POR_TIPO[d["tipo"]]:
                continue
            por_tipo[d["tipo"]] = por_tipo.get(d["tipo"], 0) + 1
            elegidos.append(d)
        return elegidos

    def course_title(self, slug: str) -> str | None:
        return next((c["titulo"] for c in self.cursos if c["curso"] == slug), None)


def build_query(user_messages: list[str]) -> str:
    """La última pregunta del usuario; si es muy corta ("¿y dónde está?"), se le
    suma la anterior para no perder de qué se está hablando."""
    if not user_messages:
        return ""
    last = user_messages[-1]
    if len(last.split()) < 6 and len(user_messages) > 1:
        return f"{user_messages[-2]} {last}"
    return last


# Instancia única cargada al arrancar el servidor
retriever = KnowledgeRetriever()
