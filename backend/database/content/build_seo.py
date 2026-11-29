"""
Genera las páginas públicas para buscadores a partir de los cursos escritos como código.

    python3 build_seo.py            # escribe frontend/public/aprende/, sitemap.xml y robots.txt
    python3 build_seo.py --check    # falla si algo no está al día

La app es una SPA: Google ve poco de ella y los cursos piden cuenta. Estas páginas son
HTML estático (Vercel las sirve antes de la SPA) con lo que sí puede ser público:

- /aprende                      todos los cursos
- /aprende/<curso>              temario del curso
- /aprende/<curso>/<lab>        objetivo, temas, la PRIMERA sección de teoría y la idea clave

NUNCA incluye las preguntas, sus opciones o explicaciones, las actividades ni sus
soluciones: el resto del lab pide crear una cuenta. Solo entran cursos y labs publicados.

Correrlo después de cambiar cualquier curso (junto con su buildN.py y export_uchi.py).
"""
from __future__ import annotations

import html
import importlib
import json
import math
import re
import sys
from pathlib import Path

import markdown

from export_uchi import MODULOS_DE_CURSO, SECCIONES_COMUNES, TIPOS_DE_ACTIVIDAD, primer_parrafo, secciones
from rutseg_content import course_json

AQUI = Path(__file__).resolve().parent
PUBLIC = AQUI.parent.parent.parent / 'frontend' / 'public'
SITIO = 'https://rutseg.vercel.app'
OG = f'{SITIO}/og/og-default.jpg'

DIFICULTAD = {'principiante': 'Principiante', 'intermedio': 'Intermedio', 'avanzado': 'Avanzado'}

# Rutas públicas de la app que también van al sitemap
RUTAS_APP = ['/', '/demo', '/ligas', '/forum', '/about', '/donar', '/privacy-policy', '/terms-of-use']
# Lo que no debe indexarse (pide cuenta o es personal)
NO_INDEXAR = ['/admin', '/dashboard', '/courses/', '/bienvenida', '/baja', '/reset-password', '/verify/', '/api/']


# ── utilidades ──────────────────────────────────────────────────────────────

def e(t: str) -> str:
    return html.escape(t, quote=True)


def inline(t: str) -> str:
    """Texto de un título o tema: escapa y respeta `código` y **negrita**."""
    t = e(t)
    t = re.sub(r'`([^`]+)`', r'<code>\1</code>', t)
    return re.sub(r'\*\*([^*]+)\*\*', r'<strong>\1</strong>', t)


def md(texto: str) -> str:
    return markdown.markdown(texto.strip(), extensions=['tables', 'fenced_code', 'sane_lists'], output_format='html')


def recorte(t: str, n: int = 158) -> str:
    t = ' '.join(t.split())
    return t if len(t) <= n else t[: n - 1].rsplit(' ', 1)[0].rstrip('.,;:') + '…'


def minutos(lab: dict) -> int:
    """La misma cuenta que estimate_lab_minutes() en la base."""
    palabras = len(lab['content'].split()) + sum(
        len(q['activity']['instructions'].split()) for q in lab['questions'] if q['activity'])
    mc = sum(1 for q in lab['questions'] if not q['activity'])
    act = sum(1 for q in lab['questions'] if q['activity'])
    return max(5, math.ceil(palabras / 150 + 0.75 * mc + 3 * act))


def jsonld(*datos: dict) -> str:
    return ''.join('<script type="application/ld+json">'
                   + json.dumps(d, ensure_ascii=False, separators=(',', ':')).replace('</', '<\\/')
                   + '</script>' for d in datos)


def migas(*pasos: tuple[str, str]) -> dict:
    return {'@context': 'https://schema.org', '@type': 'BreadcrumbList', 'itemListElement': [
        {'@type': 'ListItem', 'position': i + 1, 'name': n, 'item': SITIO + u} for i, (n, u) in enumerate(pasos)]}


PROVEEDOR = {'@type': 'Organization', 'name': 'RutSeg', 'url': SITIO}


def pagina(*, titulo: str, descripcion: str, ruta: str, cuerpo: str, datos: str = '') -> str:
    url = SITIO + ruta
    return f'''<!doctype html>
<html lang="es">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>{e(titulo)}</title>
<meta name="description" content="{e(descripcion)}">
<link rel="canonical" href="{url}">
<link rel="icon" type="image/svg+xml" href="/logo.svg">
<link rel="apple-touch-icon" href="/apple-touch-icon.png">
<meta property="og:site_name" content="RutSeg">
<meta property="og:locale" content="es_CO">
<meta property="og:type" content="website">
<meta property="og:title" content="{e(titulo)}">
<meta property="og:description" content="{e(descripcion)}">
<meta property="og:url" content="{url}">
<meta property="og:image" content="{OG}">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta name="twitter:card" content="summary_large_image">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=DM+Sans:wght@400;500;700&family=JetBrains+Mono:wght@400;500&family=Syne:wght@700;800&display=swap">
<link rel="stylesheet" href="/aprende/aprende.css">
{datos}
</head>
<body>
<a class="saltar" href="#contenido">Saltar al contenido</a>
<header class="barra">
  <a class="marca" href="/" aria-label="RutSeg, inicio"><img src="/logo/rutseg-blanco.svg" alt="RutSeg" width="112" height="40"></a>
  <nav aria-label="Principal">
    <a href="/aprende">Cursos</a>
    <a class="opcional" href="/demo">Prueba un lab</a>
    <a href="/login">Entrar</a>
    <a class="boton" href="/register">Crear cuenta</a>
  </nav>
</header>
<main id="contenido">
{cuerpo}
</main>
<footer class="pie">
  <p><a href="/">RutSeg</a> · laboratorios prácticos de ciberseguridad, gratis y en español.</p>
  <p><a href="/aprende">Cursos</a> · <a href="/demo">Lab de prueba</a> · <a href="/about">Acerca de</a> · <a href="/privacy-policy">Privacidad</a> · <a href="/terms-of-use">Términos</a></p>
</footer>
</body>
</html>
'''


def cta(titulo: str, texto: str, ruta_app: str) -> str:
    return f'''<section class="cta" aria-labelledby="cta-titulo">
  <h2 id="cta-titulo">{e(titulo)}</h2>
  <p>{texto}</p>
  <div class="botones">
    <a class="boton" href="/register">Crear cuenta gratis</a>
    <a class="boton secundario" href="{e(ruta_app)}">Ya tengo cuenta</a>
  </div>
  <p class="nota">¿Primero quieres ver cómo es? <a href="/demo">Haz el lab de prueba</a>, sin registrarte.</p>
</section>'''


# ── páginas ────────────────────────────────────────────────────────────────

def labs_publicados(curso: dict):
    for m in curso['modules']:
        for l in m['labs']:
            if l.get('published', True):
                yield m, l


def pagina_lab(curso: dict, modulo: dict, lab: dict, anterior, siguiente) -> str:
    sec = secciones(lab['content'])
    por_titulo = dict(sec)
    objetivo = primer_parrafo(por_titulo.get('Objetivo', ''))
    idea = primer_parrafo(por_titulo.get('Idea clave', ''))
    temas = [t for t, _ in sec if t not in SECCIONES_COMUNES]
    if not temas:
        raise ValueError(f"{curso['slug']}/{lab['slug']}: no tiene secciones de teoría")
    primera_t, primera_md = next((t, c) for t, c in sec if t not in SECCIONES_COMUNES)
    tipos = []
    for q in lab['questions']:
        if q['activity']:
            n = TIPOS_DE_ACTIVIDAD.get(q['activity']['type'], q['activity']['type'])
            if n not in tipos:
                tipos.append(n)
    n_preg = len(lab['questions'])
    ruta = f"/aprende/{curso['slug']}/{lab['slug']}"
    ruta_app = f"/courses/{curso['slug']}/{modulo['slug']}/{lab['slug']}"
    estandar = curso.get('standard_reference') or ''
    titulo = f"{lab['title']} | {curso['title']} · RutSeg"

    resto = temas[1:]
    if resto:
        sigue = 'En el lab completo sigues con ' + ', '.join(f'<em>{inline(t)}</em>' for t in resto[:4]) + \
                (' y más' if len(resto) > 4 else '') + ', '
    else:
        sigue = 'En el lab completo '
    practica = (f"practicas con {', '.join(t.lower() for t in tipos)} " if tipos else '')
    sigue += f"{practica}y respondes un quiz de {n_preg} preguntas que suma XP a tu racha."

    nav = []
    if anterior:
        nav.append(f'<a rel="prev" href="/aprende/{curso["slug"]}/{anterior["slug"]}"><span>← Anterior</span>{inline(anterior["title"])}</a>')
    if siguiente:
        nav.append(f'<a rel="next" class="sig" href="/aprende/{curso["slug"]}/{siguiente["slug"]}"><span>Siguiente →</span>{inline(siguiente["title"])}</a>')

    aviso = ''
    if lab.get('ethics'):
        aviso = ('<p class="aviso"><strong>Uso ético.</strong> Las técnicas de este lab solo se practican en sistemas '
                 'propios o con autorización por escrito. En Colombia, el acceso abusivo a un sistema es delito '
                 '(Ley 1273 de 2009). En RutSeg todo pasa en un entorno simulado.</p>')

    cuerpo = f'''<nav class="migas" aria-label="Ruta"><a href="/aprende">Cursos</a> › <a href="/aprende/{curso["slug"]}">{inline(curso["title"])}</a> › <span aria-current="page">{inline(lab["title"])}</span></nav>
<article class="lab">
  <p class="ceja">{e(estandar + ' · ' if estandar else '')}{inline(modulo["title"])}</p>
  <h1>{inline(lab["title"])}</h1>
  <ul class="datos" aria-label="Datos del laboratorio">
    <li>{DIFICULTAD.get(curso["difficulty"], curso["difficulty"])}</li>
    <li>≈ {minutos(lab)} min</li>
    <li>{n_preg} preguntas</li>
    {''.join(f'<li>{e(t)}</li>' for t in tipos)}
  </ul>
  <p class="objetivo">{e(objetivo)}</p>
  {aviso}
  <section aria-labelledby="temario"><h2 id="temario">Lo que vas a ver</h2>
    <ol class="temas">{''.join(f'<li>{inline(t)}</li>' for t in temas)}</ol>
  </section>
  <section class="teoria" aria-labelledby="primera">
    <h2 id="primera">{inline(primera_t)}</h2>
    {md(primera_md)}
  </section>
  {f'<aside class="idea"><p class="ceja">Idea clave</p><p>{e(idea)}</p></aside>' if idea else ''}
</article>
{cta('Sigue con el lab completo', sigue, ruta_app)}
{f'<nav class="vecinos" aria-label="Otros labs del curso">{"".join(nav)}</nav>' if nav else ''}'''

    datos = jsonld(
        {'@context': 'https://schema.org', '@type': 'LearningResource', 'name': lab['title'],
         'description': objetivo, 'url': SITIO + ruta, 'inLanguage': 'es', 'isAccessibleForFree': True,
         'learningResourceType': 'Laboratorio práctico', 'educationalLevel': DIFICULTAD.get(curso['difficulty']),
         'timeRequired': f'PT{minutos(lab)}M', 'teaches': temas, 'provider': PROVEEDOR,
         'isPartOf': {'@type': 'Course', 'name': curso['title'], 'url': f"{SITIO}/aprende/{curso['slug']}"}},
        migas(('Cursos', '/aprende'), (curso['title'], f"/aprende/{curso['slug']}"), (lab['title'], ruta)),
    )
    return pagina(titulo=titulo, descripcion=recorte(objetivo.replace('Al terminar sabrás', 'Aprende')),
                  ruta=ruta, cuerpo=cuerpo, datos=datos)


def pagina_curso(curso: dict) -> str:
    ruta = f"/aprende/{curso['slug']}"
    estandar = curso.get('standard_reference') or ''
    labs = list(labs_publicados(curso))
    total_min = sum(minutos(l) for _, l in labs)
    bloques = []
    for i, m in enumerate(curso['modules'], 1):
        ls = [l for l in m['labs'] if l.get('published', True)]
        if not ls:
            continue
        items = ''.join(
            f'<li><a href="{ruta}/{l["slug"]}">{inline(l["title"])}</a>'
            f'<span>{e(primer_parrafo(dict(secciones(l["content"])).get("Objetivo", "")).replace("Al terminar sabrás", "Sabrás"))}</span></li>'
            for l in ls)
        bloques.append(f'<section class="modulo" aria-labelledby="m{i}"><p class="ceja">Módulo {i}</p>'
                       f'<h2 id="m{i}">{inline(m["title"])}</h2><p>{e(m["description"])}</p><ol class="labs">{items}</ol></section>')
    cuerpo = f'''<nav class="migas" aria-label="Ruta"><a href="/aprende">Cursos</a> › <span aria-current="page">{inline(curso["title"])}</span></nav>
<header class="cabeza">
  <p class="ceja">{e(estandar)}</p>
  <h1>{inline(curso["title"])}</h1>
  <ul class="datos" aria-label="Datos del curso">
    <li>{DIFICULTAD.get(curso["difficulty"], curso["difficulty"])}</li>
    <li>{len(bloques)} módulos</li><li>{len(labs)} labs</li><li>≈ {round(total_min / 60, 1):g} h</li><li>Certificado gratis</li>
  </ul>
  <p class="objetivo">{e(curso["description"])}</p>
</header>
{''.join(bloques)}
{cta('Haz este curso gratis', 'Cada lab trae teoría corta, actividades en una terminal y herramientas simuladas, y un quiz. Al terminar el curso recibes un certificado verificable.', f"/courses/{curso['slug']}")}'''
    datos = jsonld(
        {'@context': 'https://schema.org', '@type': 'Course', 'name': curso['title'],
         'description': recorte(curso['description'], 300), 'url': SITIO + ruta, 'inLanguage': 'es',
         'isAccessibleForFree': True, 'educationalLevel': DIFICULTAD.get(curso['difficulty']), 'provider': PROVEEDOR,
         'offers': {'@type': 'Offer', 'category': 'Free', 'price': 0, 'priceCurrency': 'COP'},
         'hasCourseInstance': {'@type': 'CourseInstance', 'courseMode': 'Online', 'courseWorkload': f'PT{total_min}M'}},
        migas(('Cursos', '/aprende'), (curso['title'], ruta)),
    )
    return pagina(titulo=f"{curso['title']}: curso gratis · RutSeg", descripcion=recorte(curso['description']),
                  ruta=ruta, cuerpo=cuerpo, datos=datos)


def pagina_indice(cursos: list[dict]) -> str:
    tarjetas = []
    for c in cursos:
        n = len(list(labs_publicados(c)))
        tarjetas.append(
            f'<li class="tarjeta"><p class="ceja">{e(c.get("standard_reference") or "")}</p>'
            f'<h2><a href="/aprende/{c["slug"]}">{inline(c["title"])}</a></h2>'
            f'<p>{e(recorte(c["description"], 220))}</p>'
            f'<p class="pie-tarjeta">{DIFICULTAD.get(c["difficulty"], c["difficulty"])} · {n} labs</p></li>')
    n_labs = sum(len(list(labs_publicados(c))) for c in cursos)
    cuerpo = f'''<header class="cabeza">
  <p class="ceja">Cursos</p>
  <h1>Aprende ciberseguridad práctica, gratis y en español</h1>
  <p class="objetivo">{len(cursos)} cursos y {n_labs} laboratorios: de las bases (ética, HTTP, redes, Linux) a las 10 categorías del OWASP Top 10:2025, con terminal y herramientas simuladas en el navegador, rachas diarias y certificados verificables.</p>
</header>
<ol class="tarjetas">{''.join(tarjetas)}</ol>
{cta('Empieza hoy', 'Crea tu cuenta y arranca por Fundamentos de Ciberseguridad: no necesitas saber nada antes.', '/dashboard')}'''
    datos = jsonld({'@context': 'https://schema.org', '@type': 'ItemList', 'itemListElement': [
        {'@type': 'ListItem', 'position': i + 1, 'url': f"{SITIO}/aprende/{c['slug']}"} for i, c in enumerate(cursos)]})
    return pagina(titulo='Cursos de ciberseguridad gratis en español · RutSeg',
                  descripcion=recorte(f'{len(cursos)} cursos y {n_labs} laboratorios prácticos de ciberseguridad: OWASP Top 10:2025, redes, criptografía y pentesting, con terminal en el navegador y certificado.'),
                  ruta='/aprende', cuerpo=cuerpo, datos=datos)


def sitemap(rutas: list[str]) -> str:
    urls = ''.join(f'  <url><loc>{SITIO}{"" if r == "/" else r}</loc></url>\n' for r in rutas)
    return f'<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n{urls}</urlset>\n'


def robots() -> str:
    return ('# Generado por backend/database/content/build_seo.py\nUser-agent: *\nAllow: /\n'
            + ''.join(f'Disallow: {r}\n' for r in NO_INDEXAR) + f'\nSitemap: {SITIO}/sitemap.xml\n')


def generar() -> dict[str, str]:
    """{ruta relativa a frontend/public: contenido}"""
    cursos = []
    for nombre in MODULOS_DE_CURSO:
        c = course_json(importlib.import_module(nombre).CURSO)
        if c.get('published', True) and any(True for _ in labs_publicados(c)):
            cursos.append(c)
    archivos = {'aprende/index.html': pagina_indice(cursos)}
    rutas = list(RUTAS_APP) + ['/aprende']
    for c in cursos:
        archivos[f"aprende/{c['slug']}/index.html"] = pagina_curso(c)
        rutas.append(f"/aprende/{c['slug']}")
        labs = list(labs_publicados(c))
        slugs = [l['slug'] for _, l in labs]
        if len(slugs) != len(set(slugs)):
            raise ValueError(f"{c['slug']}: hay slugs de lab repetidos")
        for i, (m, l) in enumerate(labs):
            ant = labs[i - 1][1] if i > 0 else None
            sig = labs[i + 1][1] if i + 1 < len(labs) else None
            archivos[f"aprende/{c['slug']}/{l['slug']}/index.html"] = pagina_lab(c, m, l, ant, sig)
            rutas.append(f"/aprende/{c['slug']}/{l['slug']}")
    archivos['sitemap.xml'] = sitemap(rutas)
    archivos['robots.txt'] = robots()
    for texto in archivos.values():
        # Red de seguridad: nada del quiz ni de las soluciones
        assert 'correct_at' not in texto and '"solution"' not in texto
    return archivos


def main() -> int:
    archivos = generar()
    generados = {PUBLIC / r for r in archivos}
    viejos = {p for p in (PUBLIC / 'aprende').rglob('index.html')} - generados if (PUBLIC / 'aprende').exists() else set()
    if '--check' in sys.argv:
        mal = [r for r, t in archivos.items() if not (PUBLIC / r).exists() or (PUBLIC / r).read_text(encoding='utf-8') != t]
        if mal or viejos:
            print(f'{len(mal)} páginas desactualizadas y {len(viejos)} sobrantes: corre python3 build_seo.py')
            return 1
        print(f'Páginas públicas al día ({len(archivos)} archivos).')
        return 0
    for p in viejos:
        p.unlink()
    for r, t in archivos.items():
        p = PUBLIC / r
        p.parent.mkdir(parents=True, exist_ok=True)
        if not p.exists() or p.read_text(encoding='utf-8') != t:
            p.write_text(t, encoding='utf-8', newline='\n')
    print(f'Escritas {len(archivos) - 2} páginas en frontend/public/aprende/, sitemap.xml ({len(archivos) - 2 + len(RUTAS_APP)} URLs) y robots.txt.')
    return 0


if __name__ == '__main__':
    sys.exit(main())
