// El JWT permanece solo en memoria: no se guarda en localStorage,
// sessionStorage ni cookies. Al recargar hay que iniciar sesión otra vez.
let current = null;
let expiryTimer;
const listeners = new Set();

export function readClaims(token) {
  const payload = token.split('.')[1];
  if (!payload) throw new Error('El servidor no devolvió un JWT válido.');
  const base64 = payload.replace(/-/g, '+').replace(/_/g, '/');
  const raw = atob(base64.padEnd(Math.ceil(base64.length / 4) * 4, '='));
  return JSON.parse(new TextDecoder().decode(Uint8Array.from(raw, c => c.charCodeAt(0))));
}

export const session = {
  get: () => current,
  onChange(listener) { listeners.add(listener); return () => listeners.delete(listener); },
  start(tokenResponse, email) {
    const claims = readClaims(tokenResponse.accessToken);
    const expiresAt = Number(claims.exp) * 1000;
    if (!Number.isFinite(expiresAt) || expiresAt <= Date.now()) {
      throw new Error('El token recibido ya está vencido.');
    }
    clearTimeout(expiryTimer);
    // Estos claims solo personalizan la interfaz. El backend valida
    // la firma y aplica los permisos reales en cada petición.
    current = {
      token: tokenResponse.accessToken,
      id: String(claims.sub),
      role: claims.roles?.includes('ADMIN') ? 'ADMIN' : 'CLIENTE',
      email,
      expiresAt,
    };
    expiryTimer = setTimeout(() => session.end('expired'), Math.min(expiresAt - Date.now(), 2147483647));
  },
  end(reason = 'logout') {
    clearTimeout(expiryTimer);
    current = null;
    listeners.forEach(listener => listener(reason));
  },
};
