import asyncio
import json
import logging
import os
import time
from pathlib import Path

import httpx

logger = logging.getLogger(__name__)

RUTSEG_API_URL = os.getenv("RUTSEG_API_URL", "http://localhost:3000")
REFRESH_SECONDS = int(os.getenv("CATALOG_REFRESH_SECONDS", "3600"))  # 1 hora por defecto
LABS_PATH = Path(__file__).parent / "knowledge" / "labs.json"

# Cursos del repo (los genera export_uchi.py desde los cursos como código). Son el
# respaldo cuando el backend no responde: Uchi nunca se queda sin catálogo.
with open(LABS_PATH, encoding="utf-8") as _f:
    _REPO_COURSES: list[dict] = json.load(_f)["cursos"]

# Lo que el backend dice que está publicado ahora (GET /api/courses). None = todavía
# no hubo un refresh exitoso; en ese caso se usan todos los cursos del repo.
_live_courses: list[dict] | None = None
_last_refreshed: float | None = None


def _published() -> list[dict]:
    """Cursos publicados, con el temario del repo cuando lo hay. Si el backend tiene
    un curso que el repo no conoce, se incluye solo con su título y su ruta."""
    if _live_courses is None:
        return [
            {"slug": c["curso"], "title": c["titulo"], "difficulty": c["dificultad"],
             "standard": c["estandar"], "repo": c}
            for c in _REPO_COURSES
        ]
    repo = {c["curso"]: c for c in _REPO_COURSES}
    return [
        {"slug": c["slug"], "title": c["title"], "difficulty": c["difficulty"],
         "standard": c.get("standardReference") or "", "repo": repo.get(c["slug"])}
        for c in _live_courses
    ]


def get_catalog_text() -> str:
    courses = _published()
    if not courses:
        return ("Actualmente no hay cursos publicados en RutSeg. Si te preguntan por un curso, "
                "dilo con honestidad en vez de inventar contenido.")
    n = len(courses)
    return (f"Catálogo actual: {n} curso{'s' if n != 1 else ''} publicado{'s' if n != 1 else ''}. "
            "Si te preguntan por un curso o lab que no está en este índice ni en la información "
            "recuperada, dilo con honestidad en vez de inventar el contenido.")


def get_course_index_text() -> str:
    """Una línea por curso: título, dificultad, ruta y módulos."""
    lines = []
    for c in _published():
        meta = c["difficulty"] + (f", {c['standard']}" if c["standard"] else "")
        line = f"- {c['title']} ({meta}) — /courses/{c['slug']}"
        if c["repo"]:
            line += " — módulos: " + "; ".join(m["titulo"] for m in c["repo"]["modulos"])
        lines.append(line)
    return "\n".join(lines) or "(sin cursos publicados por ahora)"


def known_course_slugs() -> set[str]:
    return {c["slug"] for c in _published()}


def get_refresh_status() -> dict:
    return {"lastRefreshedAt": _last_refreshed,
            "courseCount": len(_live_courses) if _live_courses is not None else None}


async def refresh_catalog() -> None:
    """Trae los cursos publicados desde el backend (GET /api/courses, público). Si
    falla, se conserva el último catálogo bueno conocido."""
    global _live_courses, _last_refreshed

    async with httpx.AsyncClient(timeout=10.0) as client:
        res = await client.get(f"{RUTSEG_API_URL}/api/courses")
        res.raise_for_status()
        courses = res.json()

    _live_courses = [c for c in courses if isinstance(c, dict) and c.get("slug") and c.get("title")]
    _last_refreshed = time.time()
    logger.info(f"[Catalog] Catálogo actualizado: {len(_live_courses)} curso(s) publicado(s)")


async def start_refresh_loop() -> None:
    """Refresca el catálogo al arrancar y luego cada REFRESH_SECONDS, indefinidamente.
    Cualquier error (backend caído, timeout, respuesta inesperada) se registra y se
    ignora: el loop nunca muere, solo conserva el catálogo anterior hasta el
    siguiente intento."""
    while True:
        try:
            await refresh_catalog()
        except Exception as e:
            logger.warning(f"[Catalog] No se pudo refrescar el catálogo ({e}); se conserva el anterior.")
        await asyncio.sleep(REFRESH_SECONDS)


def course_title(slug: str) -> str | None:
    for c in _published():
        if c["slug"] == slug:
            return c["title"]
    return None
