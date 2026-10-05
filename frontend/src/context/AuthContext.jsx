import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'
import { api, tokenStore } from '../services/api'

const AuthContext = createContext(null)

export function AuthProvider({ children }) {
  const [usuario, setUsuario] = useState(null)
  const [carregando, setCarregando] = useState(Boolean(tokenStore.get()))

  useEffect(() => {
    if (!tokenStore.get()) return undefined
    let ativo = true
    api('/auth/me')
      .then((data) => { if (ativo) setUsuario(data.usuario) })
      .catch(() => tokenStore.clear())
      .finally(() => { if (ativo) setCarregando(false) })
    return () => { ativo = false }
  }, [])

  useEffect(() => {
    const aoExpirar = () => { tokenStore.clear(); setUsuario(null) }
    window.addEventListener('vigia:unauthorized', aoExpirar)
    return () => window.removeEventListener('vigia:unauthorized', aoExpirar)
  }, [])

  const login = useCallback(async (email, senha) => {
    const data = await api('/auth/login', { method: 'POST', body: { email, senha } })
    tokenStore.set(data.token)
    setUsuario(data.usuario)
  }, [])

  const logout = useCallback(async () => {
    try { await api('/auth/logout', { method: 'POST' }) } catch { /* encerra a sessão local mesmo assim */ }
    tokenStore.clear()
    setUsuario(null)
  }, [])

  const value = useMemo(() => ({ usuario, carregando, login, logout }), [usuario, carregando, login, logout])
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

// eslint-disable-next-line react-refresh/only-export-components
export function useAuth() {
  const context = useContext(AuthContext)
  if (!context) throw new Error('useAuth deve ser usado dentro de AuthProvider.')
  return context
}
