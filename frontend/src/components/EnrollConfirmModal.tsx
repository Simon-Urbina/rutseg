import { useRef, useState } from 'react'
import { useDialog } from '../lib/useDialog'
import { useTheme } from '../context/ThemeContext'
import { useToast } from '../context/ToastContext'
import { api } from '../lib/api'
import type { CatalogCourse as Course } from '../pages/student/catalog'

interface Props {
  course: Course | null
  onClose: () => void
  onEnrolled: (course: Course) => void
}

export default function EnrollConfirmModal({ course, onClose, onEnrolled }: Props) {
  const { theme } = useTheme()
  const { addToast } = useToast()
  const isDark = theme === 'dark'

  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  // Al cerrar se limpia: la próxima vez abre sin el error ni la carga anteriores
  const close = () => { setLoading(false); setError(''); onClose() }

  const panelRef = useRef<HTMLDivElement>(null)
  useDialog(panelRef, !!course, () => { if (!loading) close() })

  if (!course) return null

  const handleConfirm = async () => {
    setError('')
    setLoading(true)
    try {
      await api.post(`/api/courses/${course.slug}/enroll`, {})
      addToast(`¡Inscrito en ${course.title}!`)
      setLoading(false)
      onEnrolled(course)
    } catch (err) {
      setError((err as Error).message)
      setLoading(false)
    }
  }

  return (
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center p-4 animate-fade-up-1"
      style={{
        background: 'rgba(6,13,31,0.75)',
        backdropFilter: 'blur(8px)',
        WebkitBackdropFilter: 'blur(8px)',
      }}
      onClick={() => { if (!loading) close() }}
    >
      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="enroll-title"
        onClick={e => e.stopPropagation()}
        className="hud-panel hud-static relative w-full max-w-[460px]"
        style={{
          background: isDark ? 'rgba(9,21,32,0.84)' : 'rgba(248,250,255,0.92)',
          backdropFilter: 'blur(24px)',
          WebkitBackdropFilter: 'blur(24px)',
          boxShadow: '0 32px 80px rgba(0,0,0,0.5), 0 0 60px rgba(26,63,150,0.10)',
          '--hud-border': isDark ? 'rgba(26,63,150,0.40)' : 'rgba(26,63,150,0.30)',
          '--hud-border-hover': isDark ? 'rgba(26,63,150,0.40)' : 'rgba(26,63,150,0.30)',
        } as React.CSSProperties}
      >
        {/* Top accent line */}
        <div
          className="absolute top-0 left-0 right-0 h-px"
          style={{
            background: 'linear-gradient(90deg, transparent 0%, #1A3F96 35%, #2596be 65%, transparent 100%)',
            opacity: 0.6,
          }}
        />

        <div className="relative p-8">
          {/* Icon */}
          <div
            className="w-14 h-14 rounded-2xl flex items-center justify-center mb-6"
            style={{
              background: 'rgba(26,63,150,0.10)',
              border: '1px solid rgba(26,63,150,0.25)',
            }}
          >
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#1A3F96" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
              <path d="M22 10v6M2 10l10-5 10 5-10 5z"/>
              <path d="M6 12v5c3 3 9 3 12 0v-5"/>
            </svg>
          </div>

          <p
            className="font-mono text-[0.625rem] tracking-[0.22em] uppercase mb-2"
            style={{ color: isDark ? '#7290DC' : '#1A3F96' }}
          >
            // confirmar inscripción
          </p>
          <h3
            id="enroll-title"
            className="font-display mb-3"
            style={{ fontSize: '1.5rem', lineHeight: 1.2, color: isDark ? '#C8D5EE' : '#0A1545' }}
          >
            ¿Inscribirte en{' '}
            <span style={{ color: isDark ? '#93B0F0' : '#1A3F96' }}>{course.title}</span>?
          </h3>
          <p
            className="text-[0.875rem] font-light mb-7"
            style={{ color: isDark ? '#8AA6EA' : '#2451C8', lineHeight: 1.65 }}
          >
            Vas a unirte a este curso. Tendrás acceso a sus{' '}
            <span style={{ color: isDark ? '#C8D5EE' : '#0A1545', fontWeight: 600 }}>
              {course.labCount} laboratorio{course.labCount === 1 ? '' : 's'}
            </span>
            {' '}y podrás empezar a sumar hasta{' '}
            <span style={{ color: isDark ? '#F5C500' : '#7A6500', fontWeight: 600 }}>
              {course.totalPoints.toLocaleString('es-CO')} puntos
            </span>.
          </p>

          {error && (
            <div
              className="flex items-start gap-3 px-4 py-3 rounded-xl mb-5"
              style={{
                background: isDark ? 'rgba(6,13,31,0.6)' : '#eef0f8',
                border: '1px solid rgba(26,63,150,0.25)',
                borderLeft: '3px solid #1A3F96',
              }}
            >
              <span className="font-mono text-xs mt-0.5 text-error">ERR</span>
              <p className="text-sm" style={{ color: isDark ? '#93B0F0' : '#0A1545' }}>{error}</p>
            </div>
          )}

          <div className="flex items-center gap-3">
            <button
              onClick={close}
              disabled={loading}
              className="flex-1 py-3 rounded-xl text-[0.875rem] font-medium transition-all disabled:opacity-50"
              style={{
                background: 'transparent',
                color: isDark ? '#7B9FE8' : '#1A3F96',
                border: `1px solid ${isDark ? 'rgba(26,63,150,0.22)' : 'rgba(26,63,150,0.25)'}`,
              }}
              onMouseEnter={e => {
                if (loading) return
                ;(e.currentTarget as HTMLElement).style.background = 'rgba(26,63,150,0.08)'
              }}
              onMouseLeave={e => {
                ;(e.currentTarget as HTMLElement).style.background = 'transparent'
              }}
            >
              Cancelar
            </button>
            <button
              onClick={handleConfirm}
              disabled={loading}
              className="btn-neon flex-1 py-3 rounded-xl text-[0.875rem] font-semibold disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {loading ? (
                <span className="font-mono text-xs tracking-[0.15em] cursor-blink">Inscribiendo</span>
              ) : (
                'Sí, inscribirme'
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}
