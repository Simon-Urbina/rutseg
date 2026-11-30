import { useEffect, useState } from 'react'
import { useLocation } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { api } from '../lib/api'
import { ADS_CLIENT, CONSENT_EVENT, CONSENT_KEY, adsDecision } from '../lib/adsDecision'

type AgeGroup = 'adulto' | 'adolescente' | null
type AdsQueue = unknown[] & { requestNonPersonalizedAds?: number }

function readConsent(): string | null {
  try { return localStorage.getItem(CONSENT_KEY) } catch { return null }
}

/**
 * §13, opción A: carga el script de Google AdSense solo si la persona eligió "Aceptar todo" en el aviso
 * de cookies, fuera del panel de admin. Con sesión abierta espera a saber la edad: de 14 a 17 años (o
 * sin saberla) pide anuncios no personalizados. No pinta nada.
 */
export default function AdsLoader() {
  const { token } = useAuth()
  const { pathname } = useLocation()
  const [consent, setConsent] = useState(readConsent)
  const [age, setAge] = useState<{ token: string; ageGroup: AgeGroup } | null>(null)

  useEffect(() => {
    const update = () => setConsent(readConsent())
    window.addEventListener(CONSENT_EVENT, update)
    window.addEventListener('storage', update)
    return () => { window.removeEventListener(CONSENT_EVENT, update); window.removeEventListener('storage', update) }
  }, [])

  const needAge = !!token && consent === 'all' && age?.token !== token
  useEffect(() => {
    if (!needAge || !token) return
    let alive = true
    api.get<{ ageGroup: AgeGroup }>('/api/users/me/consent')
      .then(s => { if (alive) setAge({ token, ageGroup: s.ageGroup }) })
      .catch(() => { if (alive) setAge({ token, ageGroup: null }) })
    return () => { alive = false }
  }, [needAge, token])

  const mode = needAge ? 'none' : adsDecision({ consent, path: pathname, loggedIn: !!token, ageGroup: token ? age?.ageGroup ?? null : null })

  useEffect(() => {
    if (mode === 'none') return
    const w = window as unknown as { adsbygoogle?: AdsQueue }
    w.adsbygoogle = w.adsbygoogle || []
    // Debe ir antes de que se pidan anuncios; si la página ya los cargó, aplica a los siguientes
    if (mode === 'non-personalized') w.adsbygoogle.requestNonPersonalizedAds = 1
    if (document.getElementById('adsbygoogle-js')) return
    const s = document.createElement('script')
    s.id = 'adsbygoogle-js'
    s.async = true
    s.crossOrigin = 'anonymous'
    s.src = `https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=${ADS_CLIENT}`
    document.head.appendChild(s)
  }, [mode])

  return null
}
