/**
 * Entorno de desarrollo.
 *
 * La URL queda vacia a proposito: las peticiones salen al mismo origen de
 * `ionic serve` (http://localhost:8100) y `proxy.conf.json` las redirige al
 * backend Spring Boot. Asi no se depende de CORS en desarrollo y tambien
 * funciona al abrir la aplicacion desde un telefono en la misma red.
 *
 * Para compilar con una URL absoluta (produccion o Capacitor) se usa
 * `environment.prod.ts`.
 */
export const environment = {
  production: false,
  apiBaseUrl: '',
};
