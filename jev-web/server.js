'use strict';

/**
 * Servidor local para preguntar a modelos de decision (Jev / Clef-flash).
 * Sin dependencias: solo Node 18+.
 *
 *   node server.js          -> http://127.0.0.1:4321
 */

const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const os = require('node:os');

const PORT = Number(process.env.PORT || 4321);
const HOST = '127.0.0.1';
const PUBLIC_DIR = path.join(__dirname, 'public');
const DATA_DIR = path.join(__dirname, 'data');
const SETTINGS_FILE = path.join(DATA_DIR, 'settings.json');

const OPENROUTER_DECISIONS = 'https://openrouter.ai/api/alpha/decisions';
const OPENROUTER_CHAT = 'https://openrouter.ai/api/v1/chat/completions';
const CLOUDFLARE_RUN = (accountId) =>
  `https://api.cloudflare.com/client/v4/accounts/${encodeURIComponent(accountId)}/ai/run/@cf/cloudflare/clef-flash`;

const JEV_MODEL = process.env.JEV_MODEL || '~typesafe/jev-latest';
const CHAT_MODEL = process.env.JEV_CHAT_MODEL || 'typesafe/jev-router';
const CLEF_MODEL = process.env.CLEF_MODEL || 'cloudflare/clef-flash';
const LUNA_MODEL = process.env.LUNA_MODEL || 'openai/gpt-6-luna-decisions';
const CLEF_TRANSPORT = (process.env.CLEF_TRANSPORT || 'openrouter').toLowerCase();

const MAX_BODY = 20 * 1024 * 1024; // imagenes: 8 MiB decodificadas + base64 + texto
const MAX_IMAGE_BYTES = 4 * 1024 * 1024;
const MAX_IMAGES_TOTAL = 8 * 1024 * 1024;
const MAX_IMAGES = 4;
const IMAGE_MIME = new Set(['image/png', 'image/jpeg', 'image/webp']);

/* ------------------------------------------------------------------ */
/* API key de OpenRouter (para Jev)                                    */
/* ------------------------------------------------------------------ */

function readApiKey() {
  if (process.env.OPENROUTER_API_KEY) return process.env.OPENROUTER_API_KEY.trim();

  const candidates = [
    path.join(os.homedir(), '.local', 'share', 'opencode', 'auth.json'),
    path.join(os.homedir(), '.config', 'opencode', 'auth.json'),
    path.join(process.env.APPDATA || '', 'opencode', 'auth.json'),
  ];

  for (const file of candidates) {
    try {
      const raw = JSON.parse(fs.readFileSync(file, 'utf8'));
      const key = raw?.openrouter?.key;
      if (typeof key === 'string' && key.length > 20) return key.trim();
    } catch {
      /* siguiente candidato */
    }
  }
  return null;
}

const OPENROUTER_KEY = readApiKey();

/* ------------------------------------------------------------------ */
/* Ajustes locales (credenciales de Cloudflare)                        */
/* ------------------------------------------------------------------ */

function loadSettings() {
  try {
    return JSON.parse(fs.readFileSync(SETTINGS_FILE, 'utf8'));
  } catch {
    return {};
  }
}

let settings = loadSettings();

function saveSettings(patch) {
  settings = { ...settings, ...patch };
  fs.mkdirSync(DATA_DIR, { recursive: true });
  fs.writeFileSync(SETTINGS_FILE, JSON.stringify(settings, null, 2), { mode: 0o600 });
}

function clefCreds() {
  return {
    accountId: (process.env.CLOUDFLARE_ACCOUNT_ID || settings.cfAccountId || '').trim(),
    token: (process.env.CLOUDFLARE_API_TOKEN || settings.cfToken || '').trim(),
  };
}

function clefStatus() {
  const { accountId, token } = clefCreds();
  return {
    configured: Boolean(accountId && token),
    accountId: accountId ? `${accountId.slice(0, 6)}…${accountId.slice(-4)}` : '',
    tokenFromEnv: Boolean(process.env.CLOUDFLARE_API_TOKEN),
    source: process.env.CLOUDFLARE_API_TOKEN || process.env.CLOUDFLARE_ACCOUNT_ID ? 'env' : settings.cfToken ? 'file' : null,
  };
}

/* ------------------------------------------------------------------ */
/* Helpers HTTP                                                        */
/* ------------------------------------------------------------------ */

function json(res, status, payload) {
  const body = JSON.stringify(payload);
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store',
    'Content-Length': Buffer.byteLength(body),
  });
  res.end(body);
}

function readBody(req) {
  return new Promise((resolve, reject) => {
    let size = 0;
    const chunks = [];
    req.on('data', (chunk) => {
      size += chunk.length;
      if (size > MAX_BODY) {
        reject(Object.assign(new Error('La peticion es demasiado grande (max 20 MB).'), { status: 413 }));
        req.destroy();
        return;
      }
      chunks.push(chunk);
    });
    req.on('end', () => {
      if (!chunks.length) return resolve({});
      try {
        const text = Buffer.concat(chunks).toString('utf8').replace(/^\uFEFF/, '');
        resolve(JSON.parse(text));
      } catch {
        reject(Object.assign(new Error('JSON invalido en la peticion.'), { status: 400 }));
      }
    });
    req.on('error', reject);
  });
}

function httpError(message, status) {
  return Object.assign(new Error(message), { status });
}

/* ------------------------------------------------------------------ */
/* Imagenes                                                            */
/* ------------------------------------------------------------------ */

function normalizeImages(images) {
  if (images == null || images === '') return [];
  if (!Array.isArray(images)) throw httpError('"images" debe ser una lista.', 400);
  if (images.length > MAX_IMAGES) throw httpError(`Maximo ${MAX_IMAGES} imagenes por peticion.`, 400);

  let total = 0;
  const out = [];

  for (const image of images) {
    let mime;
    let base64;

    if (typeof image === 'string') {
      const match = /^data:(image\/(?:png|jpeg|webp));base64,([A-Za-z0-9+/=\s]+)$/.exec(image.trim());
      if (!match) throw httpError('Imagen no valida: usa data URLs PNG, JPEG o WebP en base64.', 400);
      mime = match[1];
      base64 = match[2].replace(/\s/g, '');
    } else if (image && typeof image === 'object' && image.base64) {
      mime = String(image.content_type || '').toLowerCase();
      if (!IMAGE_MIME.has(mime)) throw httpError('content_type debe ser image/png, image/jpeg o image/webp.', 400);
      base64 = String(image.base64).replace(/\s/g, '');
      if (!/^[A-Za-z0-9+/=]+$/.test(base64)) throw httpError('El campo base64 no es base64 valido.', 400);
    } else {
      throw httpError('Formato de imagen no reconocido.', 400);
    }

    const bytes = Buffer.byteLength(base64, 'base64');
    if (bytes > MAX_IMAGE_BYTES) throw httpError('Cada imagen puede pesar como maximo 4 MiB.', 400);
    total += bytes;
    if (total > MAX_IMAGES_TOTAL) throw httpError('Las imagenes suman mas de 8 MiB.', 400);

    out.push(`data:${mime};base64,${base64}`);
  }

  return out;
}

/* ------------------------------------------------------------------ */
/* Construccion de la pregunta tipada                                  */
/* ------------------------------------------------------------------ */

function parseChoiceOptions(raw) {
  const lines = String(raw || '')
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean)
    .slice(0, 255);

  const criteria = {};
  for (const line of lines) {
    const match = line.match(/^([^|:]+?)\s*(?:[|:]\s*(.*))?$/);
    if (!match) continue;
    const key = match[1].trim();
    const description = (match[2] || '').trim();
    if (key) criteria[key] = description || null;
  }
  return criteria;
}

function parseScoreLevels(raw) {
  const levels = String(raw || '')
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean);
  if (levels.length < 2) throw httpError('La escala necesita al menos 2 niveles (uno por linea).', 400);
  if (levels.length > 10) throw httpError('La escala admite como maximo 10 niveles.', 400);
  return levels;
}

function buildDecision(input) {
  const question = String(input.question || '').trim();
  const context = String(input.context || '').trim();
  const type = String(input.type || 'noul');

  if (!question) throw httpError('Escribe una pregunta.', 400);

  const state = { pregunta: question };
  if (context) state.contexto = context;

  if (type === 'noul') {
    return {
      state,
      questions: {
        respuesta: {
          type: 'noul',
          instructions: question,
          criteria: {
            true: 'La respuesta a la pregunta es afirmativa segun el contexto.',
            false: 'La respuesta a la pregunta es negativa segun el contexto.',
          },
        },
      },
    };
  }

  if (type === 'choice') {
    const criteria = parseChoiceOptions(input.options);
    if (Object.keys(criteria).length < 2) throw httpError('Escribe al menos 2 opciones, una por linea.', 400);
    return { state, questions: { respuesta: { type: 'choice', instructions: question, criteria } } };
  }

  if (type === 'score') {
    return { state, questions: { respuesta: { type: 'score', instructions: question, criteria: parseScoreLevels(input.levels) } } };
  }

  throw httpError(`Tipo de pregunta no soportado: ${type}`, 400);
}

/* ------------------------------------------------------------------ */
/* Llamadas a los proveedores                                          */
/* ------------------------------------------------------------------ */

async function callOpenRouter(url, payload) {
  if (!OPENROUTER_KEY) {
    throw httpError('No encontre la API key de OpenRouter. Define OPENROUTER_API_KEY o inicia sesion en OpenCode.', 401);
  }

  const started = Date.now();
  const response = await fetch(url, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${OPENROUTER_KEY}`,
      'Content-Type': 'application/json',
      'HTTP-Referer': `http://localhost:${PORT}`,
      'X-OpenRouter-Title': 'Jev Web',
    },
    body: JSON.stringify(payload),
    signal: AbortSignal.timeout(120_000),
  });

  const text = await response.text();
  let data;
  try {
    data = text ? JSON.parse(text) : {};
  } catch {
    data = { raw: text };
  }

  if (!response.ok) {
    const detail = data?.error?.message || data?.error || data?.raw || `OpenRouter respondio ${response.status}`;
    throw httpError(String(detail), response.status);
  }

  return { ...data, provider: data.provider || 'TypeSafe', latencyMs: Date.now() - started };
}

async function callOpenRouterDecisions(payload, model) {
  if (!OPENROUTER_KEY) {
    throw httpError('Este modelo necesita la API key de OpenRouter.', 401);
  }

  const { images, state, ...rest } = payload;
  const list = Array.isArray(images) ? images : [];

  // OpenRouter exige las imagenes dentro de "state" como partes image_url.
  let finalState = state;
  if (list.length) {
    const parts = list.map((url) => ({ type: 'image_url', image_url: { url } }));
    parts.push({
      type: 'text',
      text: typeof state === 'string' ? state : JSON.stringify(state ?? ''),
    });
    finalState = parts;
  }

  const data = await callOpenRouter(OPENROUTER_DECISIONS, { ...rest, model, state: finalState });
  return { ...data, latencyMs: data.latencyMs };
}

async function callClef(payload) {
  if (CLEF_TRANSPORT === 'cloudflare') return callClefDirect(payload);
  return callOpenRouterDecisions(payload, CLEF_MODEL);
}

async function callLuna(payload) {
  return callOpenRouterDecisions(payload, LUNA_MODEL);
}

async function callClefDirect(payload) {
  const { accountId, token } = clefCreds();
  if (!accountId || !token) {
    throw httpError('Clef-flash necesita credenciales de Cloudflare. Ve a Ajustes y guarda tu Account ID y API Token.', 412);
  }

  const body = { model: CLEF_MODEL, ...payload };
  if (!Array.isArray(body.images) || body.images.length === 0) delete body.images;

  const serialized = JSON.stringify(body);
  if (Buffer.byteLength(serialized) > 13 * 1024 * 1024) {
    throw httpError('La peticion supera el limite de 13 MiB de Cloudflare (reduce las imagenes).', 413);
  }

  const started = Date.now();
  const response = await fetch(CLOUDFLARE_RUN(accountId), {
    method: 'POST',
    headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
    body: serialized,
    signal: AbortSignal.timeout(120_000),
  });

  const text = await response.text();
  let parsed;
  try {
    parsed = text ? JSON.parse(text) : {};
  } catch {
    parsed = { raw: text };
  }

  if (!response.ok || parsed?.success === false) {
    const detail =
      parsed?.errors?.map((error) => error?.message || error).filter(Boolean).join(' · ') ||
      parsed?.error?.message ||
      parsed?.raw ||
      `Cloudflare respondio ${response.status}`;
    throw httpError(String(detail), response.ok ? 502 : response.status);
  }

  const data = parsed?.result && typeof parsed.result === 'object' ? parsed.result : parsed;

  return {
    ...data,
    provider: data.provider || 'Cloudflare',
    model: data.model || 'cloudflare/clef-flash',
    latencyMs: Date.now() - started,
  };
}

/* ------------------------------------------------------------------ */
/* Estaticos                                                           */
/* ------------------------------------------------------------------ */

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.ico': 'image/x-icon',
};

function serveStatic(req, res, pathname) {
  const relative = pathname === '/' ? 'index.html' : decodeURIComponent(pathname).replace(/^\/+/, '');
  const target = path.resolve(PUBLIC_DIR, relative);

  if (!target.startsWith(PUBLIC_DIR) || !fs.existsSync(target) || !fs.statSync(target).isFile()) {
    res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
    res.end('No encontrado');
    return;
  }

  const body = fs.readFileSync(target);
  res.writeHead(200, {
    'Content-Type': MIME[path.extname(target).toLowerCase()] || 'application/octet-stream',
    'Cache-Control': 'no-cache',
    'Content-Length': body.length,
  });
  res.end(body);
}

/* ------------------------------------------------------------------ */
/* Servidor                                                            */
/* ------------------------------------------------------------------ */

const server = http.createServer(async (req, res) => {
  const url = new URL(req.url, `http://${req.headers.host || HOST}`);
  const pathname = url.pathname;

  try {
    if (pathname === '/api/health' && req.method === 'GET') {
      return json(res, 200, {
        ok: true,
        jev: { configured: Boolean(OPENROUTER_KEY), model: JEV_MODEL },
        clef: {
          configured: CLEF_TRANSPORT === 'cloudflare' ? clefStatus().configured : Boolean(OPENROUTER_KEY),
          transport: CLEF_TRANSPORT,
          model: CLEF_MODEL,
          direct: clefStatus(),
        },
        luna: { configured: Boolean(OPENROUTER_KEY), model: LUNA_MODEL },
        chatModel: CHAT_MODEL,
      });
    }

    /* -------------------- ajustes -------------------- */

    if (pathname === '/api/settings' && req.method === 'GET') {
      return json(res, 200, {
        cfAccountId: settings.cfAccountId || '',
        hasToken: Boolean(settings.cfToken),
        transport: CLEF_TRANSPORT,
        clefModel: CLEF_MODEL,
        ...clefStatus(),
      });
    }

    if (pathname === '/api/settings' && req.method === 'POST') {
      const input = await readBody(req);
      const patch = {};

      if (typeof input.cfAccountId === 'string') patch.cfAccountId = input.cfAccountId.trim();
      if (typeof input.cfToken === 'string' && input.cfToken.trim()) patch.cfToken = input.cfToken.trim();
      if (input.clear === true) {
        patch.cfAccountId = '';
        patch.cfToken = '';
      }

      saveSettings(patch);
      return json(res, 200, { ok: true, ...clefStatus() });
    }

    if (pathname === '/api/settings/test' && req.method === 'POST') {
      const data = await callClef({
        state: 'Prueba de conexion desde Jev Web.',
        questions: {
          ok: { type: 'noul', instructions: 'El sistema funciona correctamente?' },
        },
      });
      return json(res, 200, { ok: true, model: data.model, provider: data.provider, latencyMs: data.latencyMs });
    }

    /* -------------------- decisiones -------------------- */

    if (pathname === '/api/ask' && req.method === 'POST') {
      const input = await readBody(req);
      const provider = String(input.provider || 'jev').toLowerCase();
      const decision = buildDecision(input);

      if (provider === 'clef' || provider === 'luna') {
        const images = normalizeImages(input.images);
        const call = provider === 'luna' ? callLuna : callClef;
        const data = await call({ ...decision, images });
        return json(res, 200, data);
      }

      if (provider !== 'jev') {
        throw httpError(`Proveedor desconocido: ${provider}`, 400);
      }

      if (Array.isArray(input.images) && input.images.length) {
        throw httpError('Las imagenes solo estan disponibles con Clef-flash y Luna. Jev no acepta imagenes en este flujo.', 400);
      }

      const data = await callOpenRouter(OPENROUTER_DECISIONS, { model: JEV_MODEL, ...decision });
      return json(res, 200, data);
    }

    if (pathname === '/api/decisions' && req.method === 'POST') {
      const input = await readBody(req);
      const provider = String(input.provider || 'jev').toLowerCase();
      const { provider: _ignored, model, images, ...rest } = input;

      if (!rest.state || !rest.questions) {
        throw httpError('El JSON necesita "state" y "questions".', 400);
      }

      if (provider === 'clef' || provider === 'luna') {
        const payload = { ...rest, images: normalizeImages(images) };
        const data = provider === 'luna' ? await callLuna(payload) : await callClef(payload);
        return json(res, 200, data);
      }

      const data = await callOpenRouter(OPENROUTER_DECISIONS, { ...rest, model: model || JEV_MODEL });
      return json(res, 200, data);
    }

    if (pathname === '/api/chat' && req.method === 'POST') {
      const input = await readBody(req);
      const messages = Array.isArray(input.messages) ? input.messages : [];
      if (!messages.length) throw httpError('Falta el historial de mensajes.', 400);

      const data = await callOpenRouter(OPENROUTER_CHAT, {
        model: input.model || CHAT_MODEL,
        messages,
        max_tokens: 1500,
      });
      return json(res, 200, data);
    }

    if (pathname.startsWith('/api/')) {
      return json(res, 404, { error: 'Endpoint no existe.' });
    }

    if (req.method !== 'GET' && req.method !== 'HEAD') {
      return json(res, 405, { error: 'Metodo no permitido.' });
    }

    return serveStatic(req, res, pathname);
  } catch (error) {
    if (error?.name === 'TimeoutError') {
      return json(res, 504, { error: 'El modelo tardo mas de 2 minutos en responder.' });
    }
    return json(res, error.status || 500, { error: error.message || 'Error interno.' });
  }
});

server.listen(PORT, HOST, () => {
  console.log('');
  console.log('  Jev Web  ->  http://' + HOST + ':' + PORT);
  console.log('  Jev:          ' + JEV_MODEL + (OPENROUTER_KEY ? '  (key OK)' : '  (sin key)'));
  console.log('  Clef-flash:   ' + CLEF_MODEL + ' via ' + CLEF_TRANSPORT + (CLEF_TRANSPORT === 'cloudflare' && !clefStatus().configured ? '  (faltan credenciales)' : '  (listo)'));
  console.log('  Luna:         ' + LUNA_MODEL + (OPENROUTER_KEY ? '  (key OK)' : '  (sin key)'));
  console.log('  Chat:         ' + CHAT_MODEL);
  console.log('');
});
