const SESSION_KEY = 'vigiasifilis.session';
const SESSION_VALIDATION_TIMEOUT_MS = 5000;

function getApiUrl(path) {
  return `${import.meta.env.VITE_API_URL || ''}${path}`;
}

function decodeTokenPayload(token) {
  try {
    const payload = token.split('.')[1];
    if (!payload) return null;
    return JSON.parse(atob(payload.replace(/-/g, '+').replace(/_/g, '/')));
  } catch {
    return null;
  }
}

export function getSession() {
  try {
    const serializedSession = sessionStorage.getItem(SESSION_KEY);
    if (!serializedSession) return null;
    const session = JSON.parse(serializedSession);
    return session?.token && session?.usuario ? session : null;
  } catch {
    clearSession();
    return null;
  }
}

export function clearSession() {
  sessionStorage.removeItem(SESSION_KEY);
}

export function hasUsableToken() {
  const session = getSession();
  if (!session) {
    clearSession();
    return false;
  }
  const payload = decodeTokenPayload(session.token);
  const isExpired = !payload?.exp || payload.exp * 1000 <= Date.now();
  if (isExpired) clearSession();
  return !isExpired;
}

export async function login({ email, senha }) {
  const response = await fetch(getApiUrl('/api/auth/login'), {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, senha }),
  });
  let data = null;
  try { data = await response.json(); } catch { /* A interface trata falhas de forma genérica. */ }

  if (!response.ok) {
    const error = new Error(data?.erro || 'Falha ao entrar.');
    error.status = response.status;
    throw error;
  }
  if (!data?.token || !data?.usuario) throw new Error('Resposta de autenticação inválida.');
  sessionStorage.setItem(SESSION_KEY, JSON.stringify({ token: data.token, usuario: data.usuario }));
}

export async function validateSession() {
  const session = getSession();
  if (!session || !hasUsableToken()) {
    clearSession();
    return { valid: false };
  }

  const controller = new AbortController();
  const timeoutId = window.setTimeout(() => controller.abort(), SESSION_VALIDATION_TIMEOUT_MS);

  try {
    const response = await fetch(getApiUrl('/api/auth/me'), {
      headers: { Authorization: `Bearer ${session.token}` },
      signal: controller.signal,
    });
    if (!response.ok) {
      clearSession();
      return { valid: false };
    }
    return { valid: true };
  } catch {
    clearSession();
    return { valid: false };
  } finally {
    window.clearTimeout(timeoutId);
  }
}
