/**
 * Genera `src/environments/environment.ts` a partir del `.env` de la raiz.
 *
 * El navegador no puede leer un `.env` en tiempo de ejecucion, por eso el valor
 * se inyecta al compilar. Se ejecuta automaticamente antes de `npm start`,
 * `npm run build` y `npm run watch`.
 */
import { existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const frontendDir = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const envPath = resolve(frontendDir, '..', '.env');
const targetPath = resolve(frontendDir, 'src', 'environments', 'environment.ts');
const defaultUrl = 'http://localhost:8080';

if (existsSync(envPath)) {
  process.loadEnvFile(envPath);
}

const apiBaseUrl = (process.env.API_BASE_URL ?? defaultUrl).trim() || defaultUrl;
const escapedUrl = apiBaseUrl.replace(/\\/g, '\\\\').replace(/'/g, "\\'");

const content = `// Archivo generado por scripts/load-env.mjs a partir del .env de la raiz.
// No editar a mano: cambia API_BASE_URL en .env y vuelve a compilar.
export const environment = {
  apiBaseUrl: '${escapedUrl}',
};
`;

mkdirSync(dirname(targetPath), { recursive: true });
writeFileSync(targetPath, content, 'utf8');
console.log(`[load-env] API_BASE_URL = ${apiBaseUrl}`);
