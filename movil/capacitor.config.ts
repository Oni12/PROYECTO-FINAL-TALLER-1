import type { CapacitorConfig } from '@capacitor/cli';

/**
 * Configuracion de la aplicacion nativa.
 *
 * `androidScheme: 'http'` mantiene el origen `http://localhost`, que es el que
 * el backend permite en `app.cors.allowed-origin`. `allowMixedContent` permite
 * que el WebView llame por HTTP al backend local (`http://10.0.2.2:8080`) desde
 * el emulador de Android.
 */
const config: CapacitorConfig = {
  appId: 'bo.edu.uajms.biblioteca',
  appName: 'Biblioteca UAJMS',
  webDir: 'www',
  server: {
    androidScheme: 'http',
  },
  android: {
    allowMixedContent: true,
  },
};

export default config;
