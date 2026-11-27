import { environment } from '../../../environments/environment';

const CLAVE_SERVIDOR = 'biblioteca.movil.apiBaseUrl';

/** Quita espacios y la barra final para poder concatenar rutas sin duplicarlas. */
function normalizar(url: string): string {
  return url.trim().replace(/\/+$/, '');
}

/**
 * URL base del backend.
 *
 * Se toma de `src/environments`, pero puede cambiarse en el telefono desde la
 * pantalla de login (boton "Servidor"). Asi el APK no queda atado a una sola
 * direccion: sirve el tunel publico, la IP de la PC en la red Wi-Fi o
 * `10.0.2.2` en el emulador sin volver a compilar.
 */
export function getApiBaseUrl(): string {
  try {
    const guardada = localStorage.getItem(CLAVE_SERVIDOR);
    if (guardada !== null) return normalizar(guardada);
  } catch {
    // Sin acceso a localStorage: se usa el valor por defecto.
  }
  return normalizar(environment.apiBaseUrl);
}

/** Guarda una direccion propia en el dispositivo. Vacio restablece la de fabrica. */
export function guardarApiBaseUrl(url: string): void {
  const limpia = normalizar(url);
  try {
    if (limpia) {
      localStorage.setItem(CLAVE_SERVIDOR, limpia);
    } else {
      localStorage.removeItem(CLAVE_SERVIDOR);
    }
  } catch {
    // Si el almacenamiento falla se mantiene el valor anterior.
  }
}
