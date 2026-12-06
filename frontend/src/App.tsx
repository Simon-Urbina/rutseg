import { BrowserRouter, Routes, Route, Navigate, useLocation } from 'react-router-dom'
import { lazy, Suspense, useEffect, useRef, useState } from 'react'
import { ToastProvider } from './context/ToastContext'
import { ThemeProvider, useTheme } from './context/ThemeContext'
import { AuthProvider, useAuth } from './context/AuthContext'
import A11yProfileSync from './components/A11yProfileSync'
import ConsentGate from './components/ConsentGate'
import LandingPage from './pages/LandingPage'
import NotFoundPage from './pages/NotFoundPage'
import ChatWidget from './components/ChatWidget'
import CookieBanner from './components/CookieBanner'
import AdsLoader from './components/AdsLoader'
import BadgeCelebration from './components/BadgeCelebration'

// Las páginas se cargan por partes (code splitting): la portada y el 404 van en el paquete inicial;
// el resto se descarga al abrirlas. Así la primera carga baja mucho (Lighthouse, prueba del 2026-12-05).
const CatalogPage = lazy(() => import('./pages/CatalogPage'))
const LoginPage = lazy(() => import('./pages/LoginPage'))
const RegisterPage = lazy(() => import('./pages/RegisterPage'))
const ForgotPasswordPage = lazy(() => import('./pages/ForgotPasswordPage'))
const ResetPasswordPage = lazy(() => import('./pages/ResetPasswordPage'))
const DashboardPage = lazy(() => import('./pages/DashboardPage'))
const CoursePage = lazy(() => import('./pages/CoursePage'))
const LabPage = lazy(() => import('./pages/LabPage'))
const PublicProfilePage = lazy(() => import('./pages/PublicProfilePage'))
const VerifyCertificatePage = lazy(() => import('./pages/VerifyCertificatePage'))
const AboutPage = lazy(() => import('./pages/AboutPage'))
const PrivacyPolicyPage = lazy(() => import('./pages/PrivacyPolicyPage'))
const TermsOfUsePage = lazy(() => import('./pages/TermsOfUsePage'))
const AccessibilityPage = lazy(() => import('./pages/AccessibilityPage'))
const ForumPage = lazy(() => import('./pages/ForumPage'))
const DonatePage = lazy(() => import('./pages/DonatePage'))
const DonationResultPage = lazy(() => import('./pages/DonationResultPage'))
const TrialLabPage = lazy(() => import('./pages/TrialLabPage'))
const AdminDashboardPage = lazy(() => import('./pages/admin/AdminDashboardPage'))
const AdminCoursesPage = lazy(() => import('./pages/admin/AdminCoursesPage'))
const AdminCourseDetailPage = lazy(() => import('./pages/admin/AdminCourseDetailPage'))
const AdminModuleDetailPage = lazy(() => import('./pages/admin/AdminModuleDetailPage'))
const AdminLabEditorPage = lazy(() => import('./pages/admin/AdminLabEditorPage'))
const AdminUsersPage = lazy(() => import('./pages/admin/AdminUsersPage'))
const AdminUserDetailPage = lazy(() => import('./pages/admin/AdminUserDetailPage'))
const AdminAnalyticsPage = lazy(() => import('./pages/admin/AdminAnalyticsPage'))
const WelcomeSurveyPage = lazy(() => import('./pages/WelcomeSurveyPage'))
const UnsubscribePage = lazy(() => import('./pages/UnsubscribePage'))
const AdminFunnelPage = lazy(() => import('./pages/admin/AdminFunnelPage'))
const AdminForumPage = lazy(() => import('./pages/admin/AdminForumPage'))
const AdminAccessibilityPage = lazy(() => import('./pages/admin/AdminAccessibilityPage'))
const LeaguePage = lazy(() => import('./pages/LeaguePage'))

// /aprende/** son HTML estáticos (build_seo.py). Si un enlace de la SPA o de Uchi lleva
// ahí, se recarga una vez para que el servidor entregue el archivo; si aun así cae en la
// SPA (p. ej. en desarrollo), se muestra el 404 en vez de recargar sin fin.
function StaticPageRedirect() {
  const { pathname } = useLocation()
  const clave = `static-reload:${pathname}`
  // Recargó hace menos de 10 s y volvió a caer aquí: el archivo no existe
  const [yaIntentado] = useState(() => Date.now() - Number(sessionStorage.getItem(clave) ?? 0) < 10_000)
  useEffect(() => {
    if (yaIntentado) return
    sessionStorage.setItem(clave, String(Date.now()))
    window.location.replace(pathname)
  }, [clave, pathname, yaIntentado])
  return yaIntentado ? <NotFoundPage /> : null
}

// Al cambiar de página: arriba del todo y, para teclado y lector de pantalla, el foco
// en el título de la nueva página (o en su contenido), como haría una carga completa.
function ScrollToTop() {
  const { pathname } = useLocation()
  const first = useRef(true)
  useEffect(() => {
    window.scrollTo(0, 0)
    if (first.current) { first.current = false; return }
    const id = window.setTimeout(() => {
      const main = document.getElementById('contenido')
      const target = main?.querySelector<HTMLElement>('h1') ?? main
      if (!target) return
      if (target !== main && !target.hasAttribute('tabindex')) target.setAttribute('tabindex', '-1')
      target.focus({ preventScroll: true })
    }, 0)
    return () => window.clearTimeout(id)
  }, [pathname])
  return null
}

function PrivateRoute({ children }: { children: React.ReactNode }) {
  const { token } = useAuth()
  return token ? <>{children}</> : <Navigate to="/login" replace />
}

function PublicRoute({ children }: { children: React.ReactNode }) {
  const { token } = useAuth()
  return !token ? <>{children}</> : <Navigate to="/dashboard" replace />
}

function AdminRoute({ children }: { children: React.ReactNode }) {
  const { token, user } = useAuth()
  if (!token) return <Navigate to="/login" replace />
  return user?.role === 'admin' ? <>{children}</> : <Navigate to="/dashboard" replace />
}

function AppShell() {
  const { theme } = useTheme()
  const isDark = theme === 'dark'

  return (
    <div className="min-h-screen" style={{ background: isDark ? '#060D1F' : '#EEF3FC' }}>
      <a
        href="#contenido"
        className="skip-link"
        onClick={e => {
          const main = document.getElementById('contenido')
          if (!main) return
          e.preventDefault()
          main.focus()
          main.scrollIntoView()
        }}
      >
        Saltar al contenido
      </a>
      <ScrollToTop />
      <Suspense fallback={<PageLoading />}>
      <Routes>
        {/* Public landing */}
        <Route path="/" element={<LandingPage />} />

        {/* Auth pages — own layout, no header */}
        <Route path="/login" element={<PublicRoute><LoginPage /></PublicRoute>} />
        <Route path="/register" element={<PublicRoute><RegisterPage /></PublicRoute>} />
        <Route path="/forgot-password" element={<ForgotPasswordPage />} />
        <Route path="/reset-password" element={<ResetPasswordPage />} />

        {/* App pages — header + content */}
        {/* Test de perfil al terminar el registro y baja de los recordatorios (§10) */}
        <Route path="/bienvenida" element={<PrivateRoute><WelcomeSurveyPage /></PrivateRoute>} />
        <Route path="/baja" element={<UnsubscribePage />} />

        <Route path="/dashboard" element={<PrivateRoute><DashboardPage /></PrivateRoute>} />

        {/* Catálogo: los cursos sobre la ruta, con tu avance */}
        <Route path="/cursos" element={<PrivateRoute><CatalogPage /></PrivateRoute>} />

        {/* Ligas semanales (La Ruta) */}
        <Route path="/ligas" element={<PrivateRoute><LeaguePage /></PrivateRoute>} />

        {/* Course navigation */}
        <Route path="/courses/:slug" element={
          <PrivateRoute>
            <CoursePage />
          </PrivateRoute>
        } />

        {/* Lab page */}
        <Route path="/courses/:slug/:moduleSlug/:labSlug" element={
          <PrivateRoute>
            <LabPage />
          </PrivateRoute>
        } />

        {/* Admin panel */}
        <Route path="/admin" element={<AdminRoute><AdminDashboardPage /></AdminRoute>} />
        <Route path="/admin/courses" element={<AdminRoute><AdminCoursesPage /></AdminRoute>} />
        <Route path="/admin/courses/:courseSlug" element={<AdminRoute><AdminCourseDetailPage /></AdminRoute>} />
        <Route path="/admin/courses/:courseSlug/:moduleSlug" element={<AdminRoute><AdminModuleDetailPage /></AdminRoute>} />
        <Route path="/admin/courses/:courseSlug/:moduleSlug/:labSlug" element={<AdminRoute><AdminLabEditorPage /></AdminRoute>} />
        <Route path="/admin/users" element={<AdminRoute><AdminUsersPage /></AdminRoute>} />
        <Route path="/admin/foro" element={<AdminRoute><AdminForumPage /></AdminRoute>} />
        <Route path="/admin/accesibilidad" element={<AdminRoute><AdminAccessibilityPage /></AdminRoute>} />
        <Route path="/admin/users/:id" element={<AdminRoute><AdminUserDetailPage /></AdminRoute>} />
        <Route path="/admin/analytics" element={<AdminRoute><AdminAnalyticsPage /></AdminRoute>} />
        <Route path="/admin/analytics/abandono" element={<AdminRoute><AdminFunnelPage /></AdminRoute>} />

        {/* Public user profiles */}
        <Route path="/u/:username" element={<PublicProfilePage />} />

        {/* Verificación pública de certificados */}
        <Route path="/verify/:username/:courseSlug/:code" element={<VerifyCertificatePage />} />

        {/* About page */}
        <Route path="/about" element={<AboutPage />} />

        {/* Forum */}
        <Route path="/forum" element={<ForumPage />} />

        {/* Donaciones — públicas, sin login */}
        <Route path="/donar" element={<DonatePage />} />
        <Route path="/donar/gracias" element={<DonationResultPage />} />

        {/* Laboratorio de prueba — público, sin login, sin backend */}
        <Route path="/demo" element={<TrialLabPage />} />

        {/* Privacy policy */}
        <Route path="/privacy-policy" element={<PrivacyPolicyPage />} />

        {/* Accesibilidad (§11): qué se ofrece y reporte de barreras */}
        <Route path="/accesibilidad" element={<AccessibilityPage />} />

        {/* Terms of use */}
        <Route path="/terms-of-use" element={<TermsOfUsePage />} />

        {/* Páginas públicas estáticas (SEO): si se llega por la SPA, se recargan desde el servidor */}
        <Route path="/aprende/*" element={<StaticPageRedirect />} />

        {/* 404 */}
        <Route path="*" element={<NotFoundPage />} />
      </Routes>
      </Suspense>
      <ChatWidget />
      <BadgeCelebration />
      <A11yProfileSync />
      <ConsentGate />
      <CookieBanner />
      <AdsLoader />
    </div>
  )
}

/** Mientras llega el código de una página: un aviso discreto, sin saltos de diseño. */
function PageLoading() {
  return (
    <div role="status" style={{ minHeight: '60vh', display: 'grid', placeItems: 'center', color: 'var(--ex-muted, #9FB2E2)', fontSize: '.95rem' }}>
      Cargando…
    </div>
  )
}

export default function App() {
  return (
    <BrowserRouter>
      <ThemeProvider>
        <AuthProvider>
          <ToastProvider>
            <AppShell />
          </ToastProvider>
        </AuthProvider>
      </ThemeProvider>
    </BrowserRouter>
  )
}
