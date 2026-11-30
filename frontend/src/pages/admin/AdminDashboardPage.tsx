import { useNavigate } from 'react-router-dom'
import { useTheme } from '../../context/ThemeContext'
import { PageShell } from './AdminCourseDetailPage'

function IconBook() {
  return (
    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
      <path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20" />
      <path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z" />
    </svg>
  )
}

function IconUsers() {
  return (
    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
      <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" />
      <circle cx="9" cy="7" r="4" />
      <path d="M23 21v-2a4 4 0 0 0-3-3.87" />
      <path d="M16 3.13a4 4 0 0 1 0 7.75" />
    </svg>
  )
}

function IconChart() {
  return (
    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
      <path d="M3 3v18h18" />
      <rect x="7" y="13" width="3" height="5" />
      <rect x="12" y="9" width="3" height="9" />
      <rect x="17" y="5" width="3" height="13" />
    </svg>
  )
}

const CARDS = [
  {
    to: '/admin/courses',
    title: 'Cursos y contenido',
    description: 'Cursos, módulos, laboratorios y preguntas de los quizzes.',
    icon: <IconBook />,
  },
  {
    to: '/admin/users',
    title: 'Usuarios',
    description: 'Datos de cuenta, rol y contraseña de los usuarios registrados.',
    icon: <IconUsers />,
  },
  {
    to: '/admin/analytics',
    title: 'Estadísticas',
    description: 'Gráficas y KPIs sobre usuarios, puntos, cursos y actividad de la plataforma.',
    icon: <IconChart />,
  },
  {
    to: '/admin/foro',
    title: 'Foro',
    description: 'Reportes pendientes, comentarios ocultos y baneos del foro.',
    icon: <IconUsers />,
  },
  {
    to: '/admin/accesibilidad',
    title: 'Accesibilidad',
    description: 'Barreras que reportan las personas desde la página de Accesibilidad.',
    icon: <IconUsers />,
  },
  {
    to: '/admin/analytics#ruta',
    title: 'La Ruta de cada curso',
    description: 'En qué laboratorio se quedan los estudiantes, quiénes no han vuelto y qué preguntas les cuestan más.',
    icon: <IconChart />,
  },
]

export default function AdminDashboardPage() {
  const { theme } = useTheme()
  const isDark = theme === 'dark'
  const navigate = useNavigate()

  return (
    <PageShell isDark={isDark}>
      <button
        onClick={() => navigate(-1)}
        className="flex items-center gap-1.5 font-mono text-[0.6875rem] tracking-[0.18em] uppercase transition-colors mb-6"
        style={{ color: isDark ? '#7290DC' : '#3A5FBB' }}
        onMouseEnter={e => (e.currentTarget.style.color = '#2596be')}
        onMouseLeave={e => (e.currentTarget.style.color = isDark ? '#7290DC' : '#3A5FBB')}
      >
        <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round">
          <polyline points="15 18 9 12 15 6"/>
        </svg>
        Volver
      </button>

      <p className="font-mono text-[0.625rem] tracking-[0.22em] uppercase mb-2" style={{ color: isDark ? '#7290DC' : '#1A3F96' }}>
        // panel de administración
      </p>
      <h1 className="font-display mb-8" style={{ fontSize: 'clamp(1.8rem, 3vw, 2.4rem)', color: isDark ? '#C8D5EE' : '#0A1545' }}>
        ¿Qué quieres administrar?
      </h1>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {CARDS.map(card => (
          <button
            key={card.to}
            onClick={() => navigate(card.to)}
            className="hud-panel flex flex-col items-start gap-3 p-8 text-left"
            style={{
              background: isDark ? 'rgba(13,27,70,0.85)' : '#f8faff',
              '--hud-border': isDark ? 'rgba(26,63,150,0.30)' : 'rgba(26,63,150,0.22)',
              '--hud-border-hover': '#1A3F96',
              '--hud-focus': '#2596be',
            } as React.CSSProperties}
          >
            <div className="flex items-center gap-3">
              <div
                className="flex items-center justify-center w-12 h-12 rounded-xl shrink-0"
                style={{ background: isDark ? 'rgba(37,150,190,0.12)' : 'rgba(26,63,150,0.08)', color: isDark ? '#7B9FE8' : '#1A3F96' }}
              >
                {card.icon}
              </div>
              <h2 className="font-display" style={{ fontSize: '1.3rem', color: isDark ? '#C8D5EE' : '#0A1545' }}>
                {card.title}
              </h2>
            </div>
            <p className="text-[0.875rem]" style={{ color: isDark ? '#7B9FE8' : '#2451C8' }}>
              {card.description}
            </p>
          </button>
        ))}
      </div>
    </PageShell>
  )
}
