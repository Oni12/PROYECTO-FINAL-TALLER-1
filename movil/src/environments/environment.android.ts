/**
 * Entorno para el APK de Android.
 *
 * El emulador de Android accede a la PC anfitriona mediante `10.0.2.2`.
 * Para un telefono fisico se usa la IP de la PC en la red Wi-Fi compartida
 * (hotspot del telefono); con el hotspot "Infinix HOT 20" la PC recibe
 * `10.196.39.53`.
 *
 * Si la IP cambia, no hace falta recompilar: en la pantalla de login se toca
 * el enlace "Servidor" y se escribe la direccion nueva.
 */
export const environment = {
  production: true,
  apiBaseUrl: 'http://10.196.39.53:8080',
};
