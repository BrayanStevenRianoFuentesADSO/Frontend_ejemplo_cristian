import { CONFIG } from './config.js';
import { session } from './session.js';

export class ApiError extends Error {
  constructor(message, status = 0) { super(message); this.name = 'ApiError'; this.status = status; }
}

export async function request(path, { method = 'GET', body, authenticated = true } = {}) {
  const auth = session.get();
  const headers = { Accept: 'application/json, application/problem+json' };
  if (body !== undefined) headers['Content-Type'] = 'application/json';
  if (authenticated && auth?.token) headers.Authorization = `Bearer ${auth.token}`;
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), CONFIG.timeoutMs);
  try {
    const response = await fetch(`${CONFIG.apiBaseUrl.replace(/\/$/, '')}${path}`, {
      method, headers, signal: controller.signal,
      // No utilizamos cookies. El JWT se envía explícitamente arriba.
      credentials: 'omit',
      cache: 'no-store',
      ...(body !== undefined ? { body: JSON.stringify(body) } : {}),
    });
    const raw = await response.text();
    let payload;
    try { payload = raw ? JSON.parse(raw) : null; } catch { payload = null; }
    if (!response.ok) {
      if (response.status === 401 && authenticated) session.end('expired');
      const fallback = {
        400: 'Revisa los datos enviados y las reglas de la operación.',
        401: authenticated ? 'Tu sesión venció. Inicia sesión nuevamente.' : 'Correo o contraseña incorrectos.',
        403: 'Tu cuenta no tiene permiso para esta operación.',
        404: 'No encontramos el recurso solicitado.',
        409: 'La operación entra en conflicto con un registro existente.',
        500: 'El servidor no pudo completar la operación. Inténtalo más tarde.',
      };
      // No mostramos HTML de error ni trazas internas del servidor.
      throw new ApiError(response.status >= 500 ? fallback[500] : (payload?.detail || fallback[response.status] || 'No fue posible completar la operación.'), response.status);
    }
    return payload;
  } catch (error) {
    if (error instanceof ApiError) throw error;
    if (error.name === 'AbortError') throw new ApiError('La API tardó demasiado en responder. Vuelve a intentarlo.');
    throw new ApiError('No se pudo conectar con la API. Comprueba que esté iniciada y que CORS permita el origen del frontend.');
  } finally { clearTimeout(timeout); }
}

function id(value) {
  const text = String(value);
  if (!/^[1-9]\d*$/.test(text)) throw new ApiError('El identificador debe ser un entero positivo.', 400);
  return encodeURIComponent(text);
}

// Los 13 endpoints reales del backend, centralizados para no duplicar rutas.
export const api = {
  auth: {
    register: data => request('/api/auth/registro', { method: 'POST', body: data, authenticated: false }),
    login: data => request('/api/auth/login', { method: 'POST', body: data, authenticated: false }),
  },
  categories: {
    list: () => request('/api/categorias'),
    get: value => request(`/api/categorias/${id(value)}`),
    create: data => request('/api/categorias', { method: 'POST', body: data }),
  },
  products: {
    list: () => request('/api/productos'),
    get: value => request(`/api/productos/${id(value)}`),
    byCategory: value => request(`/api/productos/categoria/${id(value)}`),
    create: data => request('/api/productos', { method: 'POST', body: data }),
  },
  orders: {
    list: () => request('/api/pedidos'),
    mine: () => request('/api/pedidos/mios'),
    get: value => request(`/api/pedidos/${id(value)}`),
    create: detalles => request('/api/pedidos', { method: 'POST', body: { detalles } }),
  },
};
