import { defineConfig, loadEnv, type Plugin } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { existsSync, readFileSync } from 'node:fs'

// SEO: en el build, mete en #root la captura de la landing (scripts/prerender_landing.py)
// para que los buscadores lean su texto sin ejecutar JavaScript. React la reemplaza al
// montar. Fuera de "/" (o con tema claro o sesión iniciada) se borra antes de pintarse.
function prerenderLanding(): Plugin {
  return {
    name: 'rutseg-prerender-landing',
    apply: 'build',
    transformIndexHtml(html) {
      const archivo = new URL('./prerender/landing.html', import.meta.url)
      if (!existsSync(archivo)) return html
      const captura = readFileSync(archivo, 'utf-8')
      const limpiar = "<script>try{if(location.pathname!=='/'||localStorage.getItem('theme')==='light'||localStorage.getItem('token'))document.getElementById('root').innerHTML=''}catch(e){}</script>"
      return html.replace('<div id="root"></div>', () => `<div id="root">${captura}</div>${limpiar}`)
    },
  }
}

// App instalable (§10): lista de JS y CSS del build para que public/sw.js los guarde al
// instalarse y cualquier página abra sin conexión, no solo las ya visitadas. El panel de
// admin queda fuera (lo usa una sola persona y pesa casi la mitad).
function precacheList(): Plugin {
  return {
    name: 'rutseg-precache-list',
    apply: 'build',
    generateBundle(_options, bundle) {
      const files = Object.keys(bundle)
        .filter(f => /^assets\/.+\.(js|css)$/.test(f) && !/^assets\/Admin/.test(f))
        .sort()
        .map(f => `/${f}`)
      this.emitFile({ type: 'asset', fileName: 'precache.json', source: JSON.stringify(files) })
    },
  }
}

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '')

  return {
    plugins: [react(), tailwindcss(), prerenderLanding(), precacheList()],
    // Cambia en cada build: el service worker se registra con este valor en la URL para que
    // el navegador note cada despliegue (sw.js es igual byte a byte entre builds)
    define: { __BUILD_ID__: JSON.stringify(Date.now().toString(36)) },
    server: {
      host: env.VITE_HOST || '0.0.0.0',
      port: Number(env.VITE_PORT || 5173),
      strictPort: true,
    },
  }
})
