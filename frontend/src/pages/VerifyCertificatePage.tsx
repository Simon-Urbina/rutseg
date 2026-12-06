import { useEffect, useState } from 'react'
import { useParams, Link } from 'react-router-dom'
import { api } from '../lib/api'
import { StudentShell } from './student/ui'

interface VerifyResult {
  valid: boolean
  courseTitle?: string
  username?: string
}

/** Cordillera con la ruta punteada hasta la cima: el mismo dibujo del certificado en PDF. */
function Range() {
  return (
    <svg className="vf-range" viewBox="0 0 600 150" preserveAspectRatio="none" aria-hidden="true">
      <path d="M0 110 L70 70 L130 92 L210 40 L280 84 L350 48 L420 86 L500 22 L560 60 L600 50 L600 150 L0 150Z" fill="#8FA8DE" />
      <path d="M0 125 L100 98 L190 118 L290 88 L380 112 L470 90 L600 108 L600 150 L0 150Z" fill="#4F70C4" />
      <path d="M0 140 L160 124 L320 136 L460 120 L600 132 L600 150 L0 150Z" fill="#1E3C8F" />
      <path d="M20 138 C140 118 260 112 340 100 C420 88 460 60 500 26" fill="none" stroke="#F5C500" strokeWidth="3" strokeLinecap="round" strokeDasharray="0.1 9" />
    </svg>
  )
}

export default function VerifyCertificatePage() {
  const { username, courseSlug, code } = useParams<{ username: string; courseSlug: string; code: string }>()
  // El resultado se guarda con la clave que lo pidió: si cambia la URL, vuelve a "Verificando…" sin setState en el efecto.
  const key = `${username}/${courseSlug}/${code}`
  const [checked, setChecked] = useState<{ key: string; result: VerifyResult } | null>(null)
  const result = checked?.key === key ? checked.result : null
  const loading = Boolean(username && courseSlug && code) && result === null

  useEffect(() => {
    if (!username || !courseSlug || !code) return
    let cancelled = false
    const params = new URLSearchParams({ username, courseSlug, code })
    api.get<VerifyResult>(`/api/certificates/verify?${params.toString()}`)
      .then(data => { if (!cancelled) setChecked({ key, result: data }) })
      .catch(() => { if (!cancelled) setChecked({ key, result: { valid: false } }) })
    return () => { cancelled = true }
  }, [username, courseSlug, code, key])

  return (
    <StudentShell>
      <div className="st-narrow mx-auto">
        <p className="st-kicker">Verificar certificado</p>
        <h1 className="st-h1">{loading ? 'Verificando…' : result?.valid ? 'Certificado válido' : 'Certificado no válido'}</h1>
        <div role="status" aria-live="polite">
          {loading ? (
            <p className="st-empty">Consultando el código {code}…</p>
          ) : result?.valid ? (
            <section className="vf-card" aria-label="Datos del certificado">
              <img src="/logo/rutseg-blanco.svg" alt="RutSeg" width={86} height={52} className="vf-brand" />
              <p className="vf-kicker">Certificado de finalización</p>
              <p className="vf-name">{result.username}</p>
              <p className="vf-text">completó el curso</p>
              <p className="vf-course">{result.courseTitle}</p>
              <p className="vf-code">Código {code}</p>
              <Range />
            </section>
          ) : (
            <p className="st-note" data-tone="warn">
              No se pudo verificar este certificado: el enlace o el código no coinciden con ningún curso completado en RutSeg.
            </p>
          )}
        </div>
        {!loading && result?.valid && (
          <p className="st-muted text-[0.9rem] mt-4 mb-0">
            Acredita que {result.username} completó el contenido del curso en RutSeg, plataforma independiente de laboratorios de ciberseguridad.
            No es una certificación de competencia profesional.
          </p>
        )}
        <div className="st-actions"><Link to="/" className="st-link">Conocer RutSeg</Link></div>
      </div>
    </StudentShell>
  )
}
