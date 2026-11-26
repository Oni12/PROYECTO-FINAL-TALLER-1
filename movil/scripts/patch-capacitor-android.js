/**
 * Ajusta el modulo Android de Capacitor 6 para compilar con AGP 9 / Gradle 9,
 * que es la combinacion instalada en este equipo.
 *
 * Se ejecuta automaticamente en `npm install` (script postinstall). Los cambios
 * son idempotentes: si el archivo ya esta adaptado no lo modifica.
 */
const fs = require('fs');
const path = require('path');

const archivo = path.join(
  __dirname,
  '..',
  'node_modules',
  '@capacitor',
  'android',
  'capacitor',
  'build.gradle',
);

if (!fs.existsSync(archivo)) {
  process.exit(0);
}

const original = fs.readFileSync(archivo, 'utf8');
let texto = original;

texto = texto.replaceAll('proguard-android.txt', 'proguard-android-optimize.txt');
texto = texto.replace(/\blintOptions\s*\{/g, 'lint {');
texto = texto.replace(/\bminSdkVersion(\s+project\.hasProperty)/g, 'minSdk$1');
texto = texto.replace(/\btargetSdkVersion(\s+project\.hasProperty)/g, 'targetSdk$1');

if (texto !== original) {
  fs.writeFileSync(archivo, texto);
  console.log('[postinstall] @capacitor/android adaptado para AGP 9 / Gradle 9.');
}
