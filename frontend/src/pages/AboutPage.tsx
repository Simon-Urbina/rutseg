import { StudentShell } from './student/ui'

const INTERESTS = [
  {
    title: 'Inteligencia Artificial',
    body: 'Aprendizaje automático, modelos de lenguaje y agentes autónomos. Explorando cómo la IA puede potenciar herramientas de seguridad y educación.',
    icon: (
      <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
        <path d="M12 2a4 4 0 0 1 4 4v1h1a3 3 0 0 1 3 3v6a3 3 0 0 1-3 3H7a3 3 0 0 1-3-3v-6a3 3 0 0 1 3-3h1V6a4 4 0 0 1 4-4Z"/>
        <circle cx="9" cy="13" r="1"/><circle cx="15" cy="13" r="1"/>
        <path d="M9 17c.83.63 1.96 1 3 1s2.17-.37 3-1"/>
      </svg>
    ),
    accent: '#2596be',
  },
  {
    title: 'Ciberseguridad',
    body: 'Hacking ético, análisis de vulnerabilidades y defensa de sistemas. La seguridad como mentalidad, no solo como herramienta.',
    icon: (
      <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
        <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/>
      </svg>
    ),
    accent: '#1A3F96',
  },
  {
    title: 'Desarrollo de Software',
    body: 'Interfaces que importan, backends que escalan. Construir productos reales es la mejor forma de aprender.',
    icon: (
      <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
        <polyline points="16 18 22 12 16 6"/><polyline points="8 6 2 12 8 18"/>
      </svg>
    ),
    accent: '#F5C500',
  },
]

const STACK = [
  {
    name: 'React 19',
    category: 'Frontend',
    icon: (
      <svg width="15" height="15" viewBox="0 0 24 24">
        <circle cx="12" cy="12" r="2.2" fill="#61DAFB" />
        <g fill="none" stroke="#61DAFB" strokeWidth="1.2">
          <ellipse cx="12" cy="12" rx="10" ry="4.4" />
          <ellipse cx="12" cy="12" rx="10" ry="4.4" transform="rotate(60 12 12)" />
          <ellipse cx="12" cy="12" rx="10" ry="4.4" transform="rotate(120 12 12)" />
        </g>
      </svg>
    ),
  },
  {
    name: 'TypeScript',
    category: 'Frontend',
    icon: (
      <svg width="15" height="15" viewBox="0 0 24 24">
        <rect width="24" height="24" rx="5" fill="#3178C6" />
        <text x="12" y="16.5" textAnchor="middle" fontFamily="ui-monospace, monospace" fontSize="11" fontWeight="700" fill="#fff">TS</text>
      </svg>
    ),
  },
  {
    name: 'Tailwind CSS v4',
    category: 'Frontend',
    icon: (
      <svg width="16" height="15" viewBox="0 0 24 24" fill="#38BDF8">
        <path d="M12 6c-2.67 0-4.33 1.33-5 4 1-1.33 2.17-1.83 3.5-1.5.76.19 1.31.74 1.91 1.35.98 1 2.11 2.15 4.59 2.15 2.67 0 4.33-1.33 5-4-1 1.33-2.17 1.83-3.5 1.5-.76-.19-1.31-.74-1.91-1.35C15.61 7.15 14.48 6 12 6zM7 12c-2.67 0-4.33 1.33-5 4 1-1.33 2.17-1.83 3.5-1.5.76.19 1.31.74 1.91 1.35.98 1 2.11 2.15 4.59 2.15 2.67 0 4.33-1.33 5-4-1 1.33-2.17 1.83-3.5 1.5-.76-.19-1.31-.74-1.91-1.35-.98-1-2.11-2.15-4.59-2.15z" />
      </svg>
    ),
  },
  {
    name: 'Hono',
    category: 'Backend',
    icon: (
      <svg width="15" height="15" viewBox="0 0 24 24" fill="#e36002">
        <path d="M12.5 2c.7 2.4-.6 3.6-1.8 5.1-.6-.7-.9-2-.9-2C7.8 6.9 6.5 9.6 6.5 12a5.5 5.5 0 0 0 11 0c0-3.4-2.6-5.4-2.9-7.2 0 0-.9 1.6-2.4.9.2-1.4.4-2.6.3-3.7z" />
      </svg>
    ),
  },
  {
    name: 'Bun',
    category: 'Backend',
    icon: (
      <svg width="15" height="15" viewBox="0 0 24 24">
        <ellipse cx="12" cy="13" rx="9" ry="7.5" fill="#FBF0DF" />
        <path d="M3.3 11.2a8.7 6 0 0 1 17.4 0" fill="none" stroke="#3a2f28" strokeWidth="1.6" />
        <circle cx="9" cy="13.5" r="1.1" fill="#3a2f28" />
        <circle cx="15" cy="13.5" r="1.1" fill="#3a2f28" />
      </svg>
    ),
  },
  {
    name: 'Supabase',
    category: 'Backend',
    icon: (
      <svg width="13" height="15" viewBox="0 0 24 24" fill="#3ECF8E">
        <path d="M13.5 2 4 14.5h7L10.5 22 20 9.5h-7L13.5 2Z" />
      </svg>
    ),
  },
  {
    name: 'FastAPI',
    category: 'IA',
    icon: (
      <svg width="13" height="15" viewBox="0 0 24 24" fill="#009688">
        <path d="M12.5 2 4.5 13h6l-1.5 9L18.5 11h-6l2-9-2 0Z" />
      </svg>
    ),
  },
  {
    name: 'Python',
    category: 'IA',
    icon: (
      <svg width="15" height="15" viewBox="0 0 24 24">
        <path fill="#3776AB" d="M12 2c-1.5 0-2.9.2-4 .5C6.8 3 6.5 4 6.5 5.3v1.9h5.5v.7H4.7C3.2 8 2 9.4 2 12s1.2 4 2.7 4h1.8v-2.3c0-1.7 1.5-3.2 3.3-3.2h4.4c1.4 0 2.5-1.1 2.5-2.5V5.3C16.7 4 16.4 3 15.2 2.5 14.1 2.2 12.7 2 12 2z" />
        <path fill="#FFD43B" d="M12 22c1.5 0 2.9-.2 4-.5.7-.3 1-1.3 1-2.6v-1.9H11.5v-.7h6.8c1.5 0 2.7-1.4 2.7-4s-1.2-4-2.7-4h-1.8v2.3c0 1.7-1.5 3.2-3.3 3.2H8.8c-1.4 0-2.5 1.1-2.5 2.5v3.4c0 1.3.3 2.3 1.5 2.6 1.1.3 2.5.5 4.2.5z" />
      </svg>
    ),
  },
  {
    name: 'Groq',
    category: 'IA',
    icon: (
      <svg width="15" height="15" viewBox="0 0 24 24">
        <circle cx="12" cy="12" r="11" fill="#F55036" />
        <text x="12" y="16.5" textAnchor="middle" fontFamily="ui-monospace, monospace" fontSize="12" fontWeight="700" fill="#fff">G</text>
      </svg>
    ),
  },
  {
    name: 'Vercel',
    category: 'Infra',
    icon: (
      <svg width="15" height="15" viewBox="0 0 24 24">
        <rect width="24" height="24" rx="5" fill="#000" />
        <path d="M12 6 19 18H5L12 6Z" fill="#fff" />
      </svg>
    ),
  },
  {
    name: 'Railway',
    category: 'Infra',
    icon: (
      <svg width="15" height="15" viewBox="0 0 24 24">
        <rect width="24" height="24" rx="5" fill="#0B0D0E" />
        <text x="12" y="16.5" textAnchor="middle" fontFamily="ui-monospace, monospace" fontSize="11" fontWeight="700" fill="#fff">R</text>
      </svg>
    ),
  },
]

const SOCIAL = [
  {
    label: 'YouTube',
    handle: '@simon__urbina',
    href: 'https://www.youtube.com/@simon__urbina',
    color: '#f87171',
    svg: (
      <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor">
        <path d="M23.5 6.19a3.02 3.02 0 0 0-2.12-2.14C19.54 3.5 12 3.5 12 3.5s-7.54 0-9.38.55A3.02 3.02 0 0 0 .5 6.19C0 8.04 0 12 0 12s0 3.96.5 5.81a3.02 3.02 0 0 0 2.12 2.14C4.46 20.5 12 20.5 12 20.5s7.54 0 9.38-.55a3.02 3.02 0 0 0 2.12-2.14C24 15.96 24 12 24 12s0-3.96-.5-5.81ZM9.75 15.5V8.5l6.25 3.5-6.25 3.5Z"/>
      </svg>
    ),
  },
  {
    label: 'Instagram',
    handle: '@simon__urbina',
    href: 'https://www.instagram.com/simon__urbina/',
    color: '#c084fc',
    svg: (
      <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor">
        <path d="M12 2.163c3.204 0 3.584.012 4.85.07 3.252.148 4.771 1.691 4.919 4.919.058 1.265.069 1.645.069 4.849 0 3.205-.012 3.584-.069 4.849-.149 3.225-1.664 4.771-4.919 4.919-1.266.058-1.644.07-4.85.07-3.204 0-3.584-.012-4.849-.07-3.26-.149-4.771-1.699-4.919-4.92-.058-1.265-.07-1.644-.07-4.849 0-3.204.013-3.583.07-4.849.149-3.227 1.664-4.771 4.919-4.919 1.266-.057 1.645-.069 4.849-.069zm0-2.163c-3.259 0-3.667.014-4.947.072-4.358.2-6.78 2.618-6.98 6.98-.059 1.281-.073 1.689-.073 4.948 0 3.259.014 3.668.072 4.948.2 4.358 2.618 6.78 6.98 6.98 1.281.058 1.689.072 4.948.072 3.259 0 3.668-.014 4.948-.072 4.354-.2 6.782-2.618 6.979-6.98.059-1.28.073-1.689.073-4.948 0-3.259-.014-3.667-.072-4.947-.196-4.354-2.617-6.78-6.979-6.98-1.281-.059-1.69-.073-4.949-.073zm0 5.838c-3.403 0-6.162 2.759-6.162 6.162s2.759 6.163 6.162 6.163 6.162-2.759 6.162-6.163c0-3.403-2.759-6.162-6.162-6.162zm0 10.162c-2.209 0-4-1.79-4-4 0-2.209 1.791-4 4-4s4 1.791 4 4c0 2.21-1.791 4-4 4zm6.406-11.845c-.796 0-1.441.645-1.441 1.44s.645 1.44 1.441 1.44c.795 0 1.439-.645 1.439-1.44s-.644-1.44-1.439-1.44z"/>
      </svg>
    ),
  },
  {
    label: 'LinkedIn',
    handle: 'simon-urbina-martinez',
    href: 'https://www.linkedin.com/in/simon-urbina-martinez/',
    color: '#60a5fa',
    svg: (
      <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor">
        <path d="M20.45 20.45h-3.55v-5.57c0-1.33-.03-3.04-1.85-3.04-1.86 0-2.14 1.45-2.14 2.95v5.66H9.36V9h3.41v1.56h.05c.47-.9 1.63-1.85 3.36-1.85 3.59 0 4.26 2.36 4.26 5.43v6.31ZM5.34 7.43a2.06 2.06 0 1 1 0-4.12 2.06 2.06 0 0 1 0 4.12ZM7.12 20.45H3.56V9h3.56v11.45ZM22.23 0H1.77C.79 0 0 .77 0 1.72v20.56C0 23.23.79 24 1.77 24h20.46c.98 0 1.77-.77 1.77-1.72V1.72C24 .77 23.21 0 22.23 0Z"/>
      </svg>
    ),
  },
]

const EMAILS = [
  {
    label: 'Google',
    handle: 'jacobitourbinalol@gmail.com',
    href: 'mailto:jacobitourbinalol@gmail.com',
    accent: '#4285F4',
    logo: (
      <svg width="24" height="24" viewBox="0 0 48 48">
        <path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3C33.9 32.9 29.4 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.9 1.2 8 3.1l5.7-5.7C34.5 6.5 29.5 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.7-.4-3.5z" />
        <path fill="#FF3D00" d="M6.3 14.7l6.6 4.8C14.5 16 18.9 13 24 13c3.1 0 5.9 1.2 8 3.1l5.7-5.7C34.5 6.5 29.5 4 24 4 16.3 4 9.7 8.3 6.3 14.7z" />
        <path fill="#4CAF50" d="M24 44c5.4 0 10.3-2.1 14-5.5l-6.5-5.4C29.4 34.6 26.8 35.5 24 35.5c-5.4 0-9.9-3.6-11.5-8.5l-6.6 5.1C9.6 39.6 16.2 44 24 44z" />
        <path fill="#1976D2" d="M43.6 20.5H24v8h11.3c-1.1 3.1-3.3 5.6-6.1 7.1l6.5 5.4C39.9 37.9 44 32 44 24c0-1.3-.1-2.7-.4-3.5z" />
      </svg>
    ),
  },
  {
    label: 'Outlook',
    handle: 'simon.urbinam@hotmail.com',
    href: 'mailto:simon.urbinam@hotmail.com',
    accent: '#0078D4',
    logo: (
      <svg width="24" height="24" viewBox="0 0 24 24">
        <rect width="24" height="24" rx="5" fill="#0078D4" />
        <circle cx="9.5" cy="12" r="4.5" fill="none" stroke="#fff" strokeWidth="2" />
        <path d="M13 8.2h6.3c.5 0 .9.4.9.9v5.8c0 .5-.4.9-.9.9H13" fill="none" stroke="#fff" strokeWidth="1.3" opacity="0.9" />
      </svg>
    ),
  },
]

export default function AboutPage() {
  return (
    <StudentShell>
      {/* Quién está detrás */}
      <header className="ab-hero">
        <div>
          <p className="st-kicker">El creador de la plataforma</p>
          <div className="ab-who">
            <img src="/media/simon_pic.jpg" alt="Simón Urbina" width={88} height={88} className="ab-photo" />
            <h1 className="st-h1 m-0">Simón Urbina</h1>
          </div>
          <p className="st-lead mt-4">
            Estudiante de <b className="text-[color:var(--ex-text)]">Ingeniería de Sistemas</b> en Colombia. Construyo software enfocado en seguridad, aprendizaje y sistemas inteligentes.
          </p>
          <ul className="st-chips mt-5" aria-label="Temas">
            {['IA y machine learning', 'Ciberseguridad', 'Desarrollo web'].map(tag => <li key={tag} className="st-chip" style={{ cursor: 'default' }}>{tag}</li>)}
          </ul>
          <ul className="ab-social" aria-label="Redes de Simón">
            {SOCIAL.map(({ label, handle, href, svg }) => (
              <li key={label}>
                <a href={href} target="_blank" rel="noopener noreferrer" className="ab-link">
                  <span aria-hidden="true">{svg}</span>
                  <span><b>{label}</b><small>{handle}</small></span>
                  <span className="sr-only"> (se abre en otra pestaña)</span>
                </a>
              </li>
            ))}
          </ul>
        </div>
        <div className="ab-term" aria-label="Perfil en formato de terminal">
          <p className="ab-term-bar" aria-hidden="true"><i /><i /><i /> simon@rutseg — whoami</p>
          <div className="ab-term-body">
            <p className="ab-cmd">$ whoami</p>
            <p>simón_urbina</p>
            <p className="ab-cmd">$ cat perfil.txt</p>
            {[
              ['nombre', 'Simón Jacobo Urbina Martínez'],
              ['rol', 'Estudiante / Desarrollador'],
              ['carrera', 'Ing. de Sistemas'],
              ['intereses', 'IA · Ciberseguridad · Desarrollo'],
              ['proyecto', 'RutSeg (Uchi)'],
            ].map(([k, v]) => <p key={k}><span className="ab-key">{k}</span>: {v}</p>)}
            <p className="ab-cmd">$ <span className="cursor-blink">_</span></p>
          </div>
        </div>
      </header>

      {/* Lo que le apasiona */}
      <section className="st-section" aria-labelledby="enfoque-h">
        <h2 id="enfoque-h" className="st-h2">Lo que me apasiona construir y aprender</h2>
        <ul className="ab-cards">
          {INTERESTS.map(({ title, body, icon, accent }) => (
            <li key={title}>
              <span className="ab-icon" style={{ color: accent }} aria-hidden="true">{icon}</span>
              <h3>{title}</h3>
              <p>{body}</p>
            </li>
          ))}
        </ul>
      </section>

      {/* Por qué existe RutSeg */}
      <section className="st-section ab-why" aria-labelledby="historia-h">
        <div className="st-prose">
          <h2 id="historia-h" className="st-h2" style={{ marginTop: 0 }}>Por qué existe RutSeg</h2>
          <p>Aprender ciberseguridad en Colombia es difícil. La mayoría de recursos son en inglés, costosos o puramente teóricos. Los estudiantes terminan viendo diapositivas sobre conceptos que nunca ponen en práctica.</p>
          <p>RutSeg nació como un proyecto independiente, construido de forma autónoma, para cambiar eso: una plataforma en español, gratuita, basada en <strong>laboratorios prácticos reales</strong> donde aprendes haciendo, no leyendo.</p>
          <p>Cada lab está diseñado para enseñar algo concreto que puedas aplicar. Sin relleno, sin teoría plana. Solo terminales, problemas, y el progreso que acumulas al resolverlos.</p>
        </div>
        <div>
          <h3 className="st-daily-h3" style={{ marginTop: 0 }}>Construido con</h3>
          <ul className="ab-stack">
            {STACK.map(({ name, category, icon }) => (
              <li key={name}><span aria-hidden="true">{icon}</span>{name}<small>{category}</small></li>
            ))}
          </ul>
          <div className="st-panel mt-6">
            <p className="st-kicker">Proyecto</p>
            <p className="font-bold text-[1.1rem] m-0">Proyecto independiente</p>
            <p className="st-muted mt-1 mb-0">Desarrollado de forma autónoma por Simón Urbina, en Colombia. Sin afiliación institucional, gratuito y en español.</p>
          </div>
        </div>
      </section>

      {/* Contacto */}
      <section className="st-section" aria-labelledby="contacto-h">
        <h2 id="contacto-h" className="st-h2">¿Tienes alguna pregunta?</h2>
        <p className="st-lead mt-2">Si quieres colaborar, reportar un problema, proponer contenido o simplemente saludar, aquí están los canales directos.</p>
        <ul className="ab-contact">
          {EMAILS.map(({ label, handle, href, logo }) => (
            <li key={label}>
              <a href={href} className="ab-link"><span aria-hidden="true">{logo}</span><span><b>{label}</b><small>{handle}</small></span></a>
            </li>
          ))}
          <li>
            <a href="https://www.linkedin.com/in/simon-urbina-martinez/" target="_blank" rel="noopener noreferrer" className="ab-link">
              <span aria-hidden="true" style={{ color: '#60a5fa' }}>
                <svg width="22" height="22" viewBox="0 0 24 24" fill="currentColor"><path d="M20.45 20.45h-3.55v-5.57c0-1.33-.03-3.04-1.85-3.04-1.86 0-2.14 1.45-2.14 2.95v5.66H9.36V9h3.41v1.56h.05c.47-.9 1.63-1.85 3.36-1.85 3.59 0 4.26 2.36 4.26 5.43v6.31ZM5.34 7.43a2.06 2.06 0 1 1 0-4.12 2.06 2.06 0 0 1 0 4.12ZM7.12 20.45H3.56V9h3.56v11.45ZM22.22 0H1.77C.79 0 0 .77 0 1.73v20.54C0 23.23.79 24 1.77 24h20.45c.98 0 1.78-.77 1.78-1.73V1.73C24 .77 23.2 0 22.22 0Z" /></svg>
              </span>
              <span><b>LinkedIn</b><small>simon-urbina-martinez</small></span>
              <span className="sr-only"> (se abre en otra pestaña)</span>
            </a>
          </li>
        </ul>
      </section>
    </StudentShell>
  )
}
