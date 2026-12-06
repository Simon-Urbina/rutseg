/* Service worker de RutSeg (§10, 2026-12-05): hace la app instalable y que abra sin conexión.
 *
 * - Páginas de la app (navegación): primero la red (con 4 s de espera); si no hay, la última
 *   copia de index.html. Las páginas de /aprende, /api y /s no pasan por aquí.
 * - /assets/* (JS y CSS con hash en el nombre, nunca cambian): primero la caché. Al instalarse
 *   guarda los de /precache.json (lo escribe el build, sin el panel de admin), así cualquier
 *   página abre sin conexión aunque no se haya visitado.
 * - Imágenes públicas (logo, íconos, insignias, media): la caché y se actualiza por detrás.
 * - Nunca se guarda nada de la API ni de otros dominios: ningún dato de la cuenta queda en la caché.
 * Al cambiar la lógica, sube VERSION para que se borren las cachés viejas.
 */
const VERSION = 'v1'
const SHELL = `rutseg-shell-${VERSION}`
const ASSETS = `rutseg-assets-${VERSION}`
const STATIC = `rutseg-static-${VERSION}`
const SHELL_KEY = '/index.html'
const PRECACHE = ['/manifest.webmanifest', '/logo.svg', '/icons/rutseg-192.png', '/icons/rutseg-512.png']

self.addEventListener('install', event => {
  event.waitUntil((async () => {
    const shell = await caches.open(SHELL)
    // La raíz es la misma index.html que sirve Vercel para todas las rutas de la app
    const res = await fetch('/', { cache: 'no-cache' })
    if (res.ok) await shell.put(SHELL_KEY, res)
    await (await caches.open(STATIC)).addAll(PRECACHE)
    // El código de todas las páginas; si alguno falla, se guardará cuando se use
    try {
      const list = await (await fetch('/precache.json', { cache: 'no-cache' })).json()
      const assets = await caches.open(ASSETS)
      await Promise.allSettled(list.map(url => assets.match(url).then(hit => hit || assets.add(url))))
    } catch { /* sin lista: solo caché en uso */ }
    await self.skipWaiting()
  })())
})

self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    const keep = new Set([SHELL, ASSETS, STATIC])
    for (const key of await caches.keys()) if (key.startsWith('rutseg-') && !keep.has(key)) await caches.delete(key)
    // Archivos de builds anteriores que ya no están en la lista actual
    try {
      const current = new Set(await (await fetch('/precache.json', { cache: 'no-cache' })).json())
      const assets = await caches.open(ASSETS)
      for (const req of await assets.keys()) {
        const path = new URL(req.url).pathname
        if (/\.(js|css)$/.test(path) && !path.startsWith('/assets/Admin') && !current.has(path)) await assets.delete(req)
      }
    } catch { /* sin conexión: se limpia en la próxima */ }
    if (self.registration.navigationPreload) await self.registration.navigationPreload.enable()
    await self.clients.claim()
  })())
})

async function trim(cacheName, max) {
  const cache = await caches.open(cacheName)
  const keys = await cache.keys()
  for (let i = 0; i < keys.length - max; i++) await cache.delete(keys[i])
}

function timeout(ms) {
  return new Promise((_, reject) => setTimeout(() => reject(new Error('timeout')), ms))
}

async function handleNavigation(event) {
  try {
    const network = (async () => (await event.preloadResponse) || fetch(event.request))()
    const res = await Promise.race([network, timeout(4000)])
    if (res.ok && (res.headers.get('content-type') || '').includes('text/html')) {
      const copy = res.clone()
      event.waitUntil(caches.open(SHELL).then(c => c.put(SHELL_KEY, copy)))
    }
    return res
  } catch {
    const cached = await caches.match(SHELL_KEY)
    return cached || new Response('<h1>Sin conexión</h1><p>Vuelve a abrir RutSeg cuando tengas internet.</p>',
      { status: 503, headers: { 'Content-Type': 'text/html; charset=utf-8' } })
  }
}

async function cacheFirst(event, cacheName, max) {
  const cached = await caches.match(event.request)
  if (cached) return cached
  const res = await fetch(event.request)
  if (res.ok) {
    const copy = res.clone()
    event.waitUntil(caches.open(cacheName).then(c => c.put(event.request, copy)).then(() => trim(cacheName, max)))
  }
  return res
}

async function staleWhileRevalidate(event, cacheName, max) {
  const cached = await caches.match(event.request)
  const update = fetch(event.request).then(res => {
    if (res.ok) {
      const copy = res.clone()
      caches.open(cacheName).then(c => c.put(event.request, copy)).then(() => trim(cacheName, max))
    }
    return res
  })
  if (cached) { event.waitUntil(update.catch(() => {})); return cached }
  return update
}

self.addEventListener('fetch', event => {
  const { request } = event
  if (request.method !== 'GET') return
  const url = new URL(request.url)
  if (url.origin !== self.location.origin) return
  const path = url.pathname
  if (path.startsWith('/api/') || path.startsWith('/_vercel/') || path.startsWith('/s/')) return

  if (request.mode === 'navigate') {
    if (path === '/aprende' || path.startsWith('/aprende/')) return
    event.respondWith(handleNavigation(event))
  } else if (path.startsWith('/assets/')) {
    event.respondWith(cacheFirst(event, ASSETS, 400))
  } else if (/^\/(icons|logo|insignias|media)\//.test(path) || path === '/logo.svg' || path === '/manifest.webmanifest') {
    event.respondWith(staleWhileRevalidate(event, STATIC, 150))
  }
})
