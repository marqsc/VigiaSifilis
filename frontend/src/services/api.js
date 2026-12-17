const TOKEN_KEY = 'vigia-token'

export const tokenStore = {
  get() { try { return window.localStorage.getItem(TOKEN_KEY) } catch { return null } },
  set(token) { try { window.localStorage.setItem(TOKEN_KEY, token) } catch { /* armazenamento indisponível */ } },
  clear() { try { window.localStorage.removeItem(TOKEN_KEY) } catch { /* armazenamento indisponível */ } },
}

export class ApiError extends Error {
  constructor(status, message, campos, dados = null) {
    super(message)
    this.status = status
    this.campos = campos || {}
    this.codigo = dados?.codigo || null
    this.pacienteExistente = dados?.pacienteExistente || null
  }
}

export async function api(path, { method = 'GET', body } = {}) {
  const token = tokenStore.get()
  let response
  try {
    response = await fetch(`/api${path}`, {
      method,
      headers: { ...(body ? { 'Content-Type': 'application/json' } : {}), ...(token ? { Authorization: `Bearer ${token}` } : {}) },
      body: body ? JSON.stringify(body) : undefined,
    })
  } catch {
    throw new ApiError(0, 'Não foi possível conectar ao servidor.')
  }
  const data = response.status === 204 ? null : await response.json().catch(() => null)
  if (!response.ok) {
    // Sessão inválida/desativada: avisa o AuthContext (exceto na própria tentativa de login).
    if (response.status === 401 && token && path !== '/auth/login') window.dispatchEvent(new Event('vigia:unauthorized'))
    throw new ApiError(response.status, data?.erro || 'Erro inesperado.', data?.campos, data)
  }
  return data
}
