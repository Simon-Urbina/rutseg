"""
Genera la base de conocimiento de Uchi sobre los cursos y labs, a partir de los
cursos escritos como código.

    python3 export_uchi.py            # escribe ../../../chatbot/knowledge/labs.json
    python3 export_uchi.py --check    # falla si el archivo no está al día

Por cada curso: título, ruta, dificultad, estándar, descripción y su temario.
Por cada lab: curso, módulo, título, ruta exacta, objetivo, temas (los títulos de
sus secciones), idea clave y los tipos de actividad.

NUNCA incluye las preguntas, sus opciones ni sus explicaciones, ni las soluciones de
las actividades (comandos esperados, respuestas, correcciones): Uchi usa esto para
orientar ("eso se ve en tal lab"), no para responder el quiz. El objetivo y la idea
clave son frases de la lección, que el estudiante ya lee.
Solo entran los cursos y labs publicados.

Correrlo después de cambiar cualquier curso (junto con su buildN.py).
"""
from __future__ import annotations

import importlib
import json
import re
from collections import Counter
import sys
from pathlib import Path

from rutseg_content import course_json

AQUI = Path(__file__).resolve().parent
SALIDA = AQUI.parent.parent.parent / 'chatbot' / 'knowledge' / 'labs.json'

# En el orden en que se muestran en la plataforma
MODULOS_DE_CURSO = ['fundamentos', 'etica', 'redes', 'pentest'] + [f'a{i:02d}' for i in range(1, 11)]

TIPOS_DE_ACTIVIDAD = {
    'terminal': 'Terminal',
    'code_review': 'Revisión de código',
    'classify': 'Clasificar',
    'order': 'Ordenar pasos',
    'http': 'Editor de peticiones',
    'log': 'Análisis de logs',
    'packets': 'Visor de paquetes',
    'memory': 'Visualizador de memoria',
}

# Secciones que tienen todos los labs; no dicen de qué trata cada uno
SECCIONES_COMUNES = {'Objetivo', 'El escenario', '🧪 Pruébalo tú', 'Idea clave'}


# Siglas que salen en casi todos los labs: no ayudan a encontrar uno en particular
SIGLAS_GENERICAS = {'IP', 'URL', 'OWASP', 'API', 'HTTP', 'HTTPS', 'JSON', 'HTML', 'GET', 'POST', 'PUT',
                    'OR', 'AND', 'PR', 'CI', 'ID', 'OK', 'PDF'}


def terminos(md: str, maximo: int = 6) -> list[str]:
    """Siglas técnicas que la lección repite (JWT, ARP, TLS…): así "¿tienen algo de JWT?" encuentra el lab
    aunque la sigla no esté en el título ni en los temas. Fuera del código, al menos dos veces."""
    siglas = re.findall(r'(?<![\w/.-])[A-Z][A-Z0-9]{1,6}(?![\w-])', texto_plano(md))
    conteo = Counter(x for x in siglas if x not in SIGLAS_GENERICAS and not re.fullmatch(r'A\d\d', x))
    return [x for x, n in conteo.most_common() if n >= 2][:maximo]


def texto_plano(md: str) -> str:
    """Quita el formato Markdown y junta las líneas en un solo párrafo."""
    t = re.sub(r'```.*?```', ' ', md, flags=re.S)
    t = re.sub(r'\[([^\]]+)\]\([^)]+\)', r'\1', t)
    t = t.replace('**', '').replace('`', '')
    t = re.sub(r'(?<!\w)\*([^*\n]+)\*(?!\w)', r'\1', t)
    t = re.sub(r'^\s*[-*]\s+', '', t, flags=re.M)
    return ' '.join(t.split())


def secciones(md: str) -> list[tuple[str, str]]:
    """[(título, contenido)] de las secciones ## de una lección."""
    partes = re.split(r'^## (.+)$', md, flags=re.M)
    return [(partes[i].strip(), partes[i + 1]) for i in range(1, len(partes) - 1, 2)]


def primer_parrafo(md: str) -> str:
    for bloque in re.split(r'\n\s*\n', md.strip()):
        if bloque.strip() and not bloque.lstrip().startswith(('|', '```')):
            return texto_plano(bloque)
    return ''


def doc_lab(curso: dict, modulo: dict, lab: dict) -> dict:
    sec = secciones(lab['content'])
    por_titulo = dict(sec)
    tipos: list[str] = []
    for q in lab['questions']:
        a = q.get('activity')
        if a:
            nombre = TIPOS_DE_ACTIVIDAD.get(a['type'], a['type'])
            if nombre not in tipos:
                tipos.append(nombre)
    return {
        'id': f"lab:{curso['slug']}/{lab['slug']}",
        'curso': curso['slug'],
        'curso_titulo': curso['title'],
        'modulo': modulo['slug'],
        'modulo_titulo': modulo['title'],
        'titulo': lab['title'],
        'ruta': f"/courses/{curso['slug']}/{modulo['slug']}/{lab['slug']}",
        'dificultad': curso['difficulty'],
        'objetivo': primer_parrafo(por_titulo.get('Objetivo', '')),
        'temas': [t for t, _ in sec if t not in SECCIONES_COMUNES],
        'idea_clave': primer_parrafo(por_titulo.get('Idea clave', '')),
        'terminos': terminos(lab['content']),
        'actividades': tipos,
        'preguntas': len(lab['questions']),
        'aviso_etico': bool(lab.get('ethics')),
    }


def doc_curso(curso: dict) -> dict:
    modulos = []
    for m in curso['modules']:
        labs = [l['title'] for l in m['labs'] if l.get('published', True)]
        if labs:
            modulos.append({'titulo': m['title'], 'descripcion': m['description'], 'labs': labs})
    return {
        'id': f"curso:{curso['slug']}",
        'curso': curso['slug'],
        'titulo': curso['title'],
        'ruta': f"/courses/{curso['slug']}",
        'dificultad': curso['difficulty'],
        'estandar': curso.get('standard_reference') or '',
        'descripcion': curso['description'],
        'modulos': modulos,
    }


def generar() -> dict:
    cursos, labs = [], []
    for nombre in MODULOS_DE_CURSO:
        c = course_json(importlib.import_module(nombre).CURSO)
        if not c.get('published', True):
            continue
        cursos.append(doc_curso(c))
        for m in c['modules']:
            for l in m['labs']:
                if l.get('published', True):
                    labs.append(doc_lab(c, m, l))
    return {
        'generado_por': 'backend/database/content/export_uchi.py (no editar a mano)',
        'cursos': cursos,
        'labs': labs,
    }


def serializar(datos: dict) -> str:
    return json.dumps(datos, ensure_ascii=False, indent=1) + '\n'


def main() -> int:
    texto = serializar(generar())
    if '--check' in sys.argv:
        actual = SALIDA.read_text(encoding='utf-8') if SALIDA.exists() else ''
        if actual != texto:
            print(f'{SALIDA} no está al día: corre python3 export_uchi.py')
            return 1
        print('labs.json de Uchi al día.')
        return 0
    SALIDA.parent.mkdir(parents=True, exist_ok=True)
    SALIDA.write_text(texto, encoding='utf-8')
    datos = json.loads(texto)
    print(f"Escrito {SALIDA.relative_to(AQUI.parent.parent.parent)}: "
          f"{len(datos['cursos'])} cursos y {len(datos['labs'])} labs.")
    return 0


if __name__ == '__main__':
    sys.exit(main())
