import { Navigate, useLocation } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'

// Exige sessão e, opcionalmente, um dos perfis informados. A API continua sendo a autoridade final.
export default function RequireAuth({ perfis, children }) {
  const { usuario, carregando } = useAuth()
  const location = useLocation()
  if (carregando) return <p style={{ padding: 32 }}>Carregando…</p>
  if (!usuario) return <Navigate to="/login" replace state={{ from: location.pathname }} />
  if (perfis && !perfis.includes(usuario.perfil)) return <Navigate to="/" replace />
  return children
}
