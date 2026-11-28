// Único lugar donde se configura la dirección del backend.
// No agregues /api al final: cada función ya incluye ese prefijo.
export const CONFIG = Object.freeze({
  apiBaseUrl: 'http://localhost:8080',
  // La API no informa moneda. Cambia este valor si tu negocio usa otra.
  currency: 'COP',
  locale: 'es-CO',
  timeoutMs: 15000,
});
