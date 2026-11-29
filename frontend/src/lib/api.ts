const BASE_URL = import.meta.env.VITE_API_URL ?? 'http://localhost:3000'

/**
 * Mensajes de error que dicen qué pasó y qué hacer (§11, WCAG 3.3.3). Los del backend ya vienen
 * en español y claros; aquí se cambian solo los genéricos o técnicos.
 */
export const NOT_AVAILABLE = 'Esta parte de RutSeg todavía no está disponible. Inténtalo de nuevo más tarde.'
export const NETWORK_ERROR = 'No pudimos conectar con RutSeg. Revisa tu conexión a internet e inténtalo de nuevo.'
export function friendlyError(status: number, serverMessage: string | undefined, hadToken: boolean): string {
  if (status === 401 && hadToken && (!serverMessage || /token/i.test(serverMessage)))
    return 'Tu sesión expiró. Copia lo que hayas escrito si lo necesitas e inicia sesión de nuevo.'
  // Ruta que el backend desplegado todavía no tiene (el frontend se publica antes que el backend)
  if (status === 404 && serverMessage === 'Ruta no encontrada.') return NOT_AVAILABLE
  if (serverMessage && serverMessage !== 'Error interno del servidor.') return serverMessage
  if (status >= 500) return 'Algo falló de nuestro lado. Espera un momento e inténtalo de nuevo; si sigue pasando, cuéntanos en la página de Accesibilidad o al correo de contacto.'
  return `Algo salió mal (error ${status}). Inténtalo de nuevo en un momento.`
}

async function send<T>(path: string, init: RequestInit, hadToken: boolean): Promise<T> {
  let res: Response
  try {
    res = await fetch(`${BASE_URL}${path}`, init)
  } catch {
    throw new Error(NETWORK_ERROR)
  }
  const data = await res.json().catch(() => null) as ({ error?: string } & Record<string, unknown>) | null
  if (!res.ok) {
    if (!data && res.status >= 502) throw new Error('RutSeg no está respondiendo en este momento. Inténtalo de nuevo en unos minutos.')
    throw new Error(friendlyError(res.status, data?.error, hadToken))
  }
  if (data === null) throw new Error('La respuesta del servidor llegó incompleta. Recarga la página e inténtalo de nuevo.')
  return data as T
}

async function request<T>(path: string, options: RequestInit = {}): Promise<T> {
  const token = localStorage.getItem('token')
  return send<T>(path, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...options.headers,
    },
  }, !!token)
}

export const api = {
  get:    <T>(path: string) => request<T>(path),
  post:   <T>(path: string, body: unknown) => request<T>(path, { method: 'POST', body: JSON.stringify(body) }),
  put:    <T>(path: string, body: unknown) => request<T>(path, { method: 'PUT', body: JSON.stringify(body) }),
  patch:  <T>(path: string, body: unknown) => request<T>(path, { method: 'PATCH', body: JSON.stringify(body) }),
  delete: <T>(path: string) => request<T>(path, { method: 'DELETE' }),
  /** Formulario con archivos: sin Content-Type, para que el navegador ponga el boundary. */
  postForm: async <T>(path: string, form: FormData): Promise<T> => {
    const token = localStorage.getItem('token')
    return send<T>(path, { method: 'POST', body: form, headers: token ? { Authorization: `Bearer ${token}` } : {} }, !!token)
  },
}
