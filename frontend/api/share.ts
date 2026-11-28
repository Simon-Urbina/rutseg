/// <reference types="node" />
/**
 * Vista previa para redes (LinkedIn, WhatsApp, X…) de un perfil o un certificado.
 *
 * La app es una SPA: los bots que arman la tarjeta de un enlace no ejecutan
 * JavaScript y solo verían el index.html genérico. Estas rutas devuelven un HTML
 * mínimo con las etiquetas Open Graph de ESE perfil o certificado y, para las
 * personas, saltan a la página real con JavaScript.
 *
 *   /s/u/:username                 → perfil público  (/u/:username)
 *   /s/c/:username/:slug/:code     → certificado     (/verify/:username/:slug/:code)
 *
 * vercel.json reescribe esas rutas a /api/share. Si el backend no responde (o el
 * perfil es privado) se usa una tarjeta genérica: el enlace nunca se rompe.
 */
export const config = { runtime: 'edge' }

const LEAGUE_NAMES: Record<number, string> = {
  1: 'Ballena jorobada', 2: 'Cangrejo azul', 3: 'Delfín rosado', 4: 'Cardenal guajiro', 5: 'Tití cabeciblanco',
  6: 'Chigüiro', 7: 'Jaguar', 8: 'Oso de anteojos', 9: 'Cóndor',
}

const SAFE_SEGMENT = /^[^/?#<>"'\\]{1,80}$/

function esc(s: string): string {
  return s.replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]!))
}

async function getJson<T>(url: string): Promise<T | null> {
  const ctrl = new AbortController()
  const timer = setTimeout(() => ctrl.abort(), 2500)
  try {
    const res = await fetch(url, { signal: ctrl.signal, headers: { accept: 'application/json' } })
    return res.ok ? ((await res.json()) as T) : null
  } catch {
    return null
  } finally {
    clearTimeout(timer)
  }
}

interface Card {
  title: string
  description: string
  image: string
  target: string
  type: 'website' | 'profile'
}

interface PublicProfile {
  isPrivate?: boolean
  username: string
  completedLabs?: number
  streak?: { current: number }
  league?: { tier: number; name: string } | null
  certificates?: unknown[]
}

export default async function handler(req: Request): Promise<Response> {
  const url = new URL(req.url)
  const origin = url.origin
  const api = (process.env.API_URL ?? process.env.VITE_API_URL ?? '').replace(/\/$/, '')
  const kind = url.searchParams.get('type')
  const username = url.searchParams.get('username') ?? ''
  const slug = url.searchParams.get('slug') ?? ''
  const code = url.searchParams.get('code') ?? ''

  const generic: Card = {
    title: 'RutSeg — ciberseguridad práctica y gratis',
    description: 'Laboratorios del OWASP Top 10:2025 con terminal en el navegador, rachas diarias y ligas semanales por La Ruta.',
    image: `${origin}/og/og-default.jpg`,
    target: '/',
    type: 'website',
  }

  let card = generic

  if (kind === 'u' && SAFE_SEGMENT.test(username)) {
    const target = `/u/${encodeURIComponent(username)}`
    card = { ...generic, title: `${username} en RutSeg`, target, type: 'profile' }
    const p = api ? await getJson<PublicProfile>(`${api}/api/users/${encodeURIComponent(username)}`) : null
    if (p && !p.isPrivate) {
      const tier = p.league?.tier ?? 1
      const league = LEAGUE_NAMES[tier] ?? 'Ballena jorobada'
      const days = p.streak?.current ?? 0
      const labs = p.completedLabs ?? 0
      const courses = p.certificates?.length ?? 0
      const parts = [
        days > 0 ? `racha de ${days} ${days === 1 ? 'día' : 'días'}` : null,
        `${labs} ${labs === 1 ? 'laboratorio' : 'laboratorios'}`,
        courses > 0 ? `${courses} ${courses === 1 ? 'curso completado' : 'cursos completados'}` : null,
      ].filter(Boolean) as string[]
      const summary = parts.join(' · ')
      card = {
        title: `${p.username} en RutSeg · Liga ${league}`,
        description: `${summary.charAt(0).toUpperCase()}${summary.slice(1)}. Aprendiendo ciberseguridad práctica con el OWASP Top 10:2025.`,
        image: `${origin}/og/og-liga-${tier}.jpg`,
        target,
        type: 'profile',
      }
    }
  } else if (kind === 'c' && [username, slug, code].every(s => SAFE_SEGMENT.test(s))) {
    const target = `/verify/${encodeURIComponent(username)}/${encodeURIComponent(slug)}/${encodeURIComponent(code)}`
    card = { ...generic, title: `Certificado de ${username} en RutSeg`, image: `${origin}/og/og-certificado.jpg`, target }
    const qs = new URLSearchParams({ username, courseSlug: slug, code })
    const v = api ? await getJson<{ valid: boolean; courseTitle?: string }>(`${api}/api/certificates/verify?${qs}`) : null
    if (v?.valid && v.courseTitle) {
      card = {
        title: `${username} completó «${v.courseTitle}» en RutSeg`,
        description: `Certificado verificable (código ${code.toUpperCase()}). Ciberseguridad práctica con el OWASP Top 10:2025.`,
        image: `${origin}/og/og-certificado.jpg`,
        target,
        type: 'website',
      }
    }
  }

  // og:url apunta al enlace para compartir (no a la SPA), para que los bots no
  // vuelvan a leer una página sin estas etiquetas.
  const shareUrl = card === generic
    ? origin
    : kind === 'u'
      ? `${origin}/s/u/${encodeURIComponent(username)}`
      : `${origin}/s/c/${encodeURIComponent(username)}/${encodeURIComponent(slug)}/${encodeURIComponent(code)}`
  const html = `<!doctype html>
<html lang="es"><head>
<meta charset="utf-8">
<title>${esc(card.title)}</title>
<meta name="description" content="${esc(card.description)}">
<meta property="og:site_name" content="RutSeg">
<meta property="og:locale" content="es_CO">
<meta property="og:type" content="${card.type}">
<meta property="og:title" content="${esc(card.title)}">
<meta property="og:description" content="${esc(card.description)}">
<meta property="og:url" content="${esc(shareUrl)}">
<meta property="og:image" content="${esc(card.image)}">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta property="og:image:alt" content="Emblema de RutSeg">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:title" content="${esc(card.title)}">
<meta name="twitter:description" content="${esc(card.description)}">
<meta name="twitter:image" content="${esc(card.image)}">
<meta name="viewport" content="width=device-width, initial-scale=1">
</head><body style="font-family:system-ui,sans-serif;background:#0A1545;color:#EEF3FC;display:grid;place-items:center;min-height:100vh;margin:0">
<p>Abriendo <a style="color:#F5C500" href="${esc(card.target)}">RutSeg</a>…</p>
<script>location.replace(${JSON.stringify(card.target).replace(/</g, '\\u003c')})</script>
</body></html>`

  return new Response(html, {
    headers: {
      'content-type': 'text/html; charset=utf-8',
      'cache-control': 'public, s-maxage=600, stale-while-revalidate=86400',
      'x-robots-tag': 'noindex',
    },
  })
}
