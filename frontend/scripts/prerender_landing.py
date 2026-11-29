"""
Captura el HTML de la landing ya renderizada para que los buscadores la lean sin
ejecutar JavaScript. El resultado (prerender/landing.html) lo mete el build en el
<div id="root"> de index.html; React lo reemplaza al cargar.

    # 1. compila y sirve el frontend
    bun run build && bunx vite preview --port 4173
    # 2. en otra terminal (requiere: pip install playwright && playwright install chromium)
    python scripts/prerender_landing.py --usuarios 23 --puntos 23850

Correrlo de nuevo cuando cambie la landing, el navbar o el footer, o cuando las cifras
(cursos, labs, puntos, usuarios) cambien bastante. Las cifras se pasan a mano porque el
backend puede estar apagado; cursos y labs salen de chatbot/knowledge/labs.json.
"""
from __future__ import annotations

import argparse
import asyncio
import json
import re
from pathlib import Path

from playwright.async_api import async_playwright

AQUI = Path(__file__).resolve().parent
SALIDA = AQUI.parent / 'prerender' / 'landing.html'
LABS = AQUI.parent.parent / 'chatbot' / 'knowledge' / 'labs.json'


async def capturar(url: str, stats: dict, chrome: str | None) -> str:
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path=chrome, args=['--no-sandbox'])
        ctx = await b.new_context(viewport={'width': 1280, 'height': 900})
        # Visitante nuevo en tema oscuro, sin el banner de cookies
        await ctx.add_init_script("localStorage.setItem('cookie_consent','essential')")

        async def api(route):
            if route.request.url.endswith('/api/stats'):
                await route.fulfill(status=200, content_type='application/json', body=json.dumps(stats))
            # Las demás (el ranking) se dejan sin responder: así quedan en "cargando" y no se
            # congela un mensaje de error en el HTML que leen los buscadores.
        await ctx.route('**/api/**', api)
        pg = await ctx.new_page()
        await pg.goto(url, wait_until='load')
        await pg.wait_for_timeout(1500)
        await pg.evaluate('window.scrollTo(0, document.body.scrollHeight)')
        await pg.wait_for_timeout(800)
        await pg.evaluate('window.scrollTo(0, 0)')
        await pg.wait_for_timeout(300)
        html = await pg.eval_on_selector('#root', 'el => el.innerHTML')
        await b.close()
    # El widget de Uchi y los diálogos no aportan a los buscadores
    html = re.sub(r'\s+data-(?:testid|state)="[^"]*"', '', html)
    return html


def main() -> None:
    ap = argparse.ArgumentParser()
    ap.add_argument('--url', default='http://localhost:4173/')
    ap.add_argument('--usuarios', type=int, required=True)
    ap.add_argument('--puntos', type=int, required=True, help='suma de puntos de los labs publicados')
    ap.add_argument('--chrome', default=None, help='ruta de Chrome si no usas el de Playwright')
    a = ap.parse_args()
    datos = json.loads(LABS.read_text(encoding='utf-8'))
    stats = {'courseCount': len(datos['cursos']), 'labCount': len(datos['labs']),
             'totalPoints': a.puntos, 'userCount': a.usuarios}
    html = asyncio.run(capturar(a.url, stats, a.chrome))
    if 'RutSeg' not in html or len(html) < 5000:
        raise SystemExit('La captura salió vacía: ¿está corriendo vite preview?')
    SALIDA.parent.mkdir(parents=True, exist_ok=True)
    SALIDA.write_text('<!-- Generado por scripts/prerender_landing.py: no editar a mano -->\n' + html + '\n',
                      encoding='utf-8', newline='\n')
    print(f'Escrito {SALIDA.relative_to(AQUI.parent)} ({len(html) // 1024} KB) con {stats}')


if __name__ == '__main__':
    main()
