import { Navigate } from 'react-router-dom'

/** La página de abandono ahora vive dentro de Estadísticas, en La Ruta de cada curso. */
export default function AdminFunnelPage() {
  return <Navigate to="/admin/analytics#ruta" replace />
}
