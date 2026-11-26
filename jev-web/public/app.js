'use strict';

const $ = (selector, root = document) => root.querySelector(selector);
const $$ = (selector, root = document) => [...root.querySelectorAll(selector)];

const store = {
  provider: 'jev',
  rawProvider: 'jev',
  type: 'noul',
  images: [],
  history: [],
  chat: [],
};

const MAX_IMAGES = 4;
const MAX_IMAGE_BYTES = 4 * 1024 * 1024;
const MAX_TOTAL_BYTES = 8 * 1024 * 1024;

/* ------------------------------------------------------------------ */
/* Utilidades                                                          */
/* ------------------------------------------------------------------ */

const pct = (value) => {
  const number = Number(value) || 0;
  const digits = number > 0 && number < 0.095 ? 1 : 0;
  return `${(number * 100).toFixed(digits)}%`;
};

const money = (value) => {
  const number = Number(value);
  if (!Number.isFinite(number) || number < 0) return '';
  if (number === 0) return '$0';
  return `$${number.toFixed(number < 0.001 ? 7 : number < 0.01 ? 6 : 4)}`;
};

const ms = (value) => (Number.isFinite(Number(value)) ? `${Math.round(Number(value))} ms` : '');

const mb = (bytes) => `${(bytes / (1024 * 1024)).toFixed(1)} MB`;

function el(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

async function api(path, body) {
  const response = await fetch(path, {
    method: body === undefined ? 'GET' : 'POST',
    headers: body === undefined ? undefined : { 'Content-Type': 'application/json' },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  const data = await response.json().catch(() => ({ error: 'Respuesta ilegible del servidor.' }));
  if (!response.ok) throw new Error(data.error || `Error ${response.status}`);
  return data;
}

function setBusy(button, busy) {
  button.disabled = busy;
  button.classList.toggle('is-loading', busy);
}

const providerName = (id) => (id === 'clef' ? 'Clef-flash' : id === 'luna' ? 'Luna' : 'Jev');

/* ------------------------------------------------------------------ */
/* Estado de conexión                                                  */
/* ------------------------------------------------------------------ */

async function checkHealth() {
  const jevPill = $('#status-jev');
  const clefPill = $('#status-clef');
  const lunaPill = $('#status-luna');

  try {
    const health = await api('/api/health');

    if (health.jev?.configured) {
      jevPill.textContent = 'Jev · OK';
      jevPill.className = 'pill pill-ok';
    } else {
      jevPill.textContent = 'Jev · sin key';
      jevPill.className = 'pill pill-bad';
    }

    if (health.clef?.configured) {
      clefPill.textContent = 'Clef · OK';
      clefPill.className = 'pill pill-ok';
    } else {
      clefPill.textContent = 'Clef · configurar';
      clefPill.className = 'pill pill-bad';
    }

    if (health.luna?.configured) {
      lunaPill.textContent = 'Luna · OK';
      lunaPill.className = 'pill pill-ok';
    } else {
      lunaPill.textContent = 'Luna · sin key';
      lunaPill.className = 'pill pill-bad';
    }
  } catch {
    jevPill.textContent = 'servidor caído';
    jevPill.className = 'pill pill-bad';
    clefPill.textContent = 'servidor caído';
    clefPill.className = 'pill pill-bad';
    lunaPill.textContent = 'servidor caído';
    lunaPill.className = 'pill pill-bad';
  }
}

/* ------------------------------------------------------------------ */
/* Tabs                                                                */
/* ------------------------------------------------------------------ */

$$('.tab').forEach((tab) => {
  tab.addEventListener('click', () => {
    $$('.tab').forEach((other) => other.classList.toggle('is-active', other === tab));
    $$('.panel').forEach((panel) => {
      panel.classList.toggle('is-active', panel.id === `panel-${tab.dataset.tab}`);
    });
  });
});

/* ------------------------------------------------------------------ */
/* Selector de proveedor                                               */
/* ------------------------------------------------------------------ */

function applyProvider(provider) {
  store.provider = provider;
  $$('#provider-switch .seg').forEach((seg) => seg.classList.toggle('is-active', seg.dataset.provider === provider));

  const acceptsImages = provider === 'clef' || provider === 'luna';
  $('#images-block').classList.toggle('is-hidden', !acceptsImages);
  $('#ask-submit .label').textContent = `Preguntar a ${providerName(provider)}`;

  if (!acceptsImages && store.images.length) {
    store.images = [];
    renderThumbs();
  }
}

$$('#provider-switch .seg').forEach((seg) => {
  seg.addEventListener('click', () => applyProvider(seg.dataset.provider));
});

$$('#raw-provider .seg').forEach((seg) => {
  seg.addEventListener('click', () => {
    store.rawProvider = seg.dataset.provider;
    $$('#raw-provider .seg').forEach((other) => other.classList.toggle('is-active', other === seg));
  });
});

/* ------------------------------------------------------------------ */
/* Tipo de pregunta                                                    */
/* ------------------------------------------------------------------ */

$$('.segmented [data-type]').forEach((seg) => {
  seg.addEventListener('click', () => {
    store.type = seg.dataset.type;
    $$('.segmented [data-type]').forEach((other) => other.classList.toggle('is-active', other === seg));
    $('#extra-choice').classList.toggle('is-hidden', store.type !== 'choice');
    $('#extra-score').classList.toggle('is-hidden', store.type !== 'score');
  });
});

$$('.chip').forEach((chip) => {
  chip.addEventListener('click', () => {
    $('#question').value = chip.dataset.fill;
    $('#question').focus();
  });
});

/* ------------------------------------------------------------------ */
/* Imágenes                                                            */
/* ------------------------------------------------------------------ */

const dropzone = $('#image-drop');
const imageInput = $('#image-input');
const thumbs = $('#thumbs');

function totalBytes() {
  return store.images.reduce((sum, image) => sum + image.bytes, 0);
}

function renderThumbs() {
  thumbs.replaceChildren();
  store.images.forEach((image, index) => {
    const box = el('div', 'thumb');
    const img = el('img');
    img.src = image.dataUrl;
    img.alt = image.name;
    box.append(img);

    const remove = el('button', '', '×');
    remove.type = 'button';
    remove.title = 'Quitar imagen';
    remove.addEventListener('click', () => {
      store.images.splice(index, 1);
      renderThumbs();
    });
    box.append(remove);

    box.append(el('span', 'kb', mb(image.bytes)));
    thumbs.append(box);
  });
}

function addImages(fileList) {
  const files = [...fileList];

  for (const file of files) {
    if (store.images.length >= MAX_IMAGES) {
      showError($('#answer'), `Máximo ${MAX_IMAGES} imágenes por consulta.`);
      break;
    }
    if (!['image/png', 'image/jpeg', 'image/webp'].includes(file.type)) {
      showError($('#answer'), `"${file.name}" no es PNG, JPEG ni WebP.`);
      continue;
    }
    if (file.size > MAX_IMAGE_BYTES) {
      showError($('#answer'), `"${file.name}" pesa ${mb(file.size)}: el máximo por imagen es 4 MB.`);
      continue;
    }
    if (totalBytes() + file.size > MAX_TOTAL_BYTES) {
      showError($('#answer'), 'Las imágenes suman más de 8 MB en total.');
      break;
    }

    const reader = new FileReader();
    reader.onload = () => {
      store.images.push({ name: file.name, bytes: file.size, dataUrl: String(reader.result) });
      renderThumbs();
    };
    reader.readAsDataURL(file);
  }
}

$('#pick-images').addEventListener('click', () => imageInput.click());
dropzone.addEventListener('click', () => imageInput.click());
dropzone.addEventListener('keydown', (event) => {
  if (event.key === 'Enter' || event.key === ' ') {
    event.preventDefault();
    imageInput.click();
  }
});

imageInput.addEventListener('change', () => {
  addImages(imageInput.files);
  imageInput.value = '';
});

dropzone.addEventListener('dragover', (event) => {
  event.preventDefault();
  dropzone.classList.add('is-over');
});
dropzone.addEventListener('dragleave', () => dropzone.classList.remove('is-over'));
dropzone.addEventListener('drop', (event) => {
  event.preventDefault();
  dropzone.classList.remove('is-over');
  if (event.dataTransfer?.files?.length) addImages(event.dataTransfer.files);
});

/* ------------------------------------------------------------------ */
/* Render de la respuesta                                              */
/* ------------------------------------------------------------------ */

function barRow(label, probability, isTop) {
  const row = el('div', `bar-row${isTop ? ' top' : ''}`);
  row.append(el('div', 'bar-label', label));

  const track = el('div', 'bar-track');
  const fill = el('div', 'bar-fill');
  fill.style.width = '0%';
  track.append(fill);
  row.append(track);

  row.append(el('div', 'bar-value', pct(probability)));
  requestAnimationFrame(() => {
    fill.style.width = `${Math.max(0, Math.min(1, Number(probability) || 0)) * 100}%`;
  });
  return row;
}

function metaRow(data) {
  const meta = el('div', 'meta');
  const usage = data.usage || {};
  const tokens = usage.input_tokens ?? usage.prompt_tokens;
  const out = usage.output_tokens ?? usage.completion_tokens;
  const cost = money(usage.cost);

  [
    data.model,
    data.provider,
    ms(data.latencyMs),
    cost || null,
    Number.isFinite(Number(tokens)) ? `${tokens} in` : null,
    Number.isFinite(Number(out)) ? `${out} out` : null,
    data.id ? String(data.id).slice(-8) : null,
  ]
    .filter(Boolean)
    .forEach((text) => meta.append(el('span', '', text)));

  return meta;
}

function renderDecision(data, note) {
  const answer = data?.answers?.respuesta;
  const card = el('div', 'result');

  if (!answer) {
    card.append(el('div', 'error', 'El modelo respondió sin la pregunta "respuesta".'));
    const details = el('details', 'json');
    details.append(el('summary', '', 'Ver JSON'));
    const pre = el('pre', '');
    pre.textContent = JSON.stringify(data, null, 2);
    details.append(pre);
    card.append(details);
    return card;
  }

  const head = el('div', 'result-head');
  const kind =
    answer.type === 'noul' ? 'pregunta de sí / no' : answer.type === 'choice' ? 'elección' : 'nivel';
  head.append(el('div', 'result-kind', `${data.provider || ''} · ${kind}`));
  if (note) head.append(el('span', 'tag', note));
  card.append(head);

  if (answer.type === 'noul') {
    const probability = Number(answer.noul) || 0;
    const verdict = el('div', 'verdict', probability >= 0.5 ? 'Sí' : 'No');
    verdict.append(el('small', '', `${pct(Math.max(probability, 1 - probability))} de confianza`));
    card.append(verdict);

    const bars = el('div', 'bars');
    bars.append(barRow('Sí', probability, probability >= 0.5));
    bars.append(barRow('No', 1 - probability, probability < 0.5));
    card.append(bars);
  }

  if (answer.type === 'choice') {
    const entries = Object.entries(answer.probabilities || {}).sort((a, b) => b[1] - a[1]);
    const verdict = el('div', 'verdict', String(answer.choice ?? '—'));
    if (Number.isFinite(Number(answer.confidence))) {
      verdict.append(el('small', '', `${pct(answer.confidence)} de confianza`));
    }
    card.append(verdict);

    const bars = el('div', 'bars');
    entries.forEach(([label, probability], index) => bars.append(barRow(label, probability, index === 0)));
    card.append(bars);
  }

  if (answer.type === 'score') {
    const score = Number(answer.score) || 0;
    const legend = answer.legend || {};
    const keys = Object.keys(legend).map(Number).sort((a, b) => a - b);
    const nearest = keys.reduce(
      (best, key) => (Math.abs(key - score) < Math.abs(best - score) ? key : best),
      keys[0] ?? 0,
    );

    const verdict = el('div', 'verdict', score.toFixed(2));
    verdict.append(el('small', '', legend[nearest] || ''));
    card.append(verdict);

    const bars = el('div', 'bars');
    Object.entries(answer.probabilities || {})
      .sort((a, b) => Number(a[0]) - Number(b[0]))
      .forEach(([level, probability]) => {
        bars.append(barRow(`${level} · ${legend[level] || ''}`.slice(0, 60), probability, Number(level) === nearest));
      });
    card.append(bars);
  }

  card.append(metaRow(data));

  const details = el('details', 'json');
  details.append(el('summary', '', 'Ver JSON del modelo'));
  const pre = el('pre', '');
  pre.textContent = JSON.stringify(data, null, 2);
  details.append(pre);
  card.append(details);

  return card;
}

function showAnswer(data) {
  const container = $('#answer');
  container.replaceChildren(renderDecision(data));
  container.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
}

function showError(container, message) {
  container.replaceChildren(el('div', 'error', message));
}

/* ------------------------------------------------------------------ */
/* Preguntar                                                           */
/* ------------------------------------------------------------------ */

$('#ask-form').addEventListener('submit', async (event) => {
  event.preventDefault();
  const button = $('#ask-submit');
  const question = $('#question').value.trim();
  if (!question) return;

  const payload = {
    provider: store.provider,
    question,
    context: $('#context').value.trim(),
    type: store.type,
    options: $('#options').value,
    levels: $('#levels').value,
  };

  if (store.provider !== 'jev' && store.images.length) {
    payload.images = store.images.map((image) => image.dataUrl);
  }

  setBusy(button, true);
  try {
    const data = await api('/api/ask', payload);
    showAnswer(data);
    pushHistory(question, data, store.provider, store.images.length);
  } catch (error) {
    showError($('#answer'), error.message);
  } finally {
    setBusy(button, false);
  }
});

/* ------------------------------------------------------------------ */
/* Historial                                                           */
/* ------------------------------------------------------------------ */

const STORAGE_KEY = 'jev-web-history-v2';

function loadHistory() {
  try {
    store.history = JSON.parse(localStorage.getItem(STORAGE_KEY) || '[]');
  } catch {
    store.history = [];
  }
  renderHistory();
}

function pushHistory(question, data, provider, imageCount) {
  store.history.unshift({ ts: Date.now(), question, data, provider, imageCount });
  store.history = store.history.slice(0, 12);
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(store.history));
  } catch {
    /* cuota llena */
  }
  renderHistory();
}

function renderHistory() {
  const wrap = $('#history-wrap');
  const list = $('#history');
  list.replaceChildren();

  if (!store.history.length) {
    wrap.classList.add('is-hidden');
    return;
  }

  wrap.classList.remove('is-hidden');
  store.history.forEach((entry) => {
    const item = el('li');
    const button = el('button');
    button.type = 'button';

    const text = el('span', 'q', `${providerName(entry.provider)} · ${entry.question}`);
    const when = el(
      'span',
      'when',
      new Date(entry.ts).toLocaleString('es', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' }),
    );
    button.append(text, when);
    button.addEventListener('click', () => {
      $('#question').value = entry.question;
      showAnswer(entry.data);
    });

    item.append(button);
    list.append(item);
  });
}

/* ------------------------------------------------------------------ */
/* Chat con jev-router                                                 */
/* ------------------------------------------------------------------ */

const messagesBox = $('#messages');
const chatInput = $('#chat-input');

function addMessage(role, text, usage) {
  const empty = $('.empty', messagesBox);
  if (empty) empty.remove();

  const wrap = el('div', `msg ${role}`);
  wrap.append(el('div', 'who', role === 'user' ? 'Tú' : 'Jev Router'));
  wrap.append(el('div', 'bubble', text));
  if (usage) wrap.append(el('div', 'usage', usage));
  messagesBox.append(wrap);
  messagesBox.scrollTop = messagesBox.scrollHeight;
  return wrap;
}

function autosize(textarea) {
  textarea.style.height = 'auto';
  textarea.style.height = `${Math.min(textarea.scrollHeight, 180)}px`;
}

chatInput.addEventListener('input', () => autosize(chatInput));

chatInput.addEventListener('keydown', (event) => {
  if (event.key === 'Enter' && (event.ctrlKey || event.metaKey)) {
    event.preventDefault();
    $('#chat-form').requestSubmit();
  }
});

$('#chat-form').addEventListener('submit', async (event) => {
  event.preventDefault();
  const text = chatInput.value.trim();
  if (!text) return;

  const button = $('.primary', event.currentTarget);
  chatInput.value = '';
  autosize(chatInput);

  store.chat.push({ role: 'user', content: text });
  addMessage('user', text);

  const thinking = addMessage('assistant', '…');

  setBusy(button, true);
  try {
    const data = await api('/api/chat', { messages: store.chat });
    const reply = data?.choices?.[0]?.message?.content || '(sin contenido)';
    thinking.querySelector('.bubble').textContent = reply;
    thinking.append(
      el('div', 'usage', `${data.model || 'modelo'} · ${ms(data.latencyMs)} · ${money(data.usage?.cost)}`),
    );
    store.chat.push({ role: 'assistant', content: reply });
  } catch (error) {
    thinking.querySelector('.bubble').textContent = `Error: ${error.message}`;
    store.chat.pop();
  } finally {
    setBusy(button, false);
    messagesBox.scrollTop = messagesBox.scrollHeight;
  }
});

/* ------------------------------------------------------------------ */
/* Modo avanzado (JSON directo)                                        */
/* ------------------------------------------------------------------ */

function summarize(id, answer) {
  if (!answer) return `${id}: —`;
  if (answer.type === 'noul') {
    const probability = Number(answer.noul) || 0;
    return `${id}: ${probability >= 0.5 ? 'Sí' : 'No'} (${pct(probability >= 0.5 ? probability : 1 - probability)})`;
  }
  if (answer.type === 'choice') return `${id}: ${answer.choice} (${pct(answer.confidence)})`;
  if (answer.type === 'score') {
    const score = Number(answer.score) || 0;
    const legend = answer.legend || {};
    const nearest = Object.keys(legend)
      .map(Number)
      .sort((a, b) => a - b)
      .reduce((best, key) => (Math.abs(key - score) < Math.abs(best - score) ? key : best), 0);
    return `${id}: ${score.toFixed(2)} · ${legend[nearest] || ''}`;
  }
  return `${id}: —`;
}

const RAW_TEMPLATE = {
  state: {
    ticket: 'Mi checkout muestra una pantalla en blanco al pulsar Pagar.',
    cliente: 'enterprise',
  },
  questions: {
    es_bug: {
      type: 'noul',
      instructions: '¿El cliente reporta un defecto del software?',
      criteria: {
        true: 'Describe comportamiento roto o inesperado del producto.',
        false: 'Es una pregunta o una petición de funcionalidad.',
      },
    },
    equipo: {
      type: 'choice',
      instructions: '¿Qué equipo debe atender el ticket?',
      criteria: {
        pagos: 'Checkout, facturación o pagos.',
        frontend: 'Renderizado, maquetación o navegador.',
        cuentas: 'Login, permisos o perfil.',
      },
    },
  },
};

$('#raw-body').value = JSON.stringify(RAW_TEMPLATE, null, 2);

$('#raw-submit').addEventListener('click', async (event) => {
  const button = event.currentTarget;
  const out = $('#raw-out');
  let body;
  try {
    body = JSON.parse($('#raw-body').value);
  } catch (error) {
    showError(out, `JSON inválido: ${error.message}`);
    return;
  }

  if (store.rawProvider !== 'jev' && store.images.length) {
    body.images = store.images.map((image) => image.dataUrl);
  }

  setBusy(button, true);
  try {
    const data = await api('/api/decisions', { ...body, provider: store.rawProvider });
    const card = el('div', 'result');
    card.append(el('div', 'result-kind', `Respuesta de ${data.provider || providerName(store.rawProvider)}`));

    Object.entries(data.answers || {}).forEach(([id, answer]) => {
      card.append(el('div', 'verdict', summarize(id, answer)));
    });

    card.append(metaRow(data));

    const details = el('details', 'json');
    details.open = true;
    details.append(el('summary', '', 'JSON completo'));
    const pre = el('pre', '');
    pre.textContent = JSON.stringify(data, null, 2);
    details.append(pre);
    card.append(details);

    out.replaceChildren(card);
  } catch (error) {
    showError(out, error.message);
  } finally {
    setBusy(button, false);
  }
});

/* ------------------------------------------------------------------ */
/* Ajustes de Cloudflare                                               */
/* ------------------------------------------------------------------ */

const settingsStatus = $('#settings-status');

function showSettingsStatus(html) {
  settingsStatus.innerHTML = html;
}

async function loadSettings() {
  try {
    const data = await api('/api/settings');
    $('#cf-account').value = data.cfAccountId || '';

    if (data.transport !== 'cloudflare') {
      const extra = data.hasToken ? ' Credenciales directas de Cloudflare guardadas (no se usan ahora).' : '';
      showSettingsStatus(
        `<span class="ok">✓ Clef-flash activo vía OpenRouter</span> · <code>${data.clefModel}</code>. ` +
          `Ya puedes enviar imágenes sin configurar nada más.${extra}`,
      );
      return;
    }

    $('#cf-token').placeholder = data.hasToken
      ? 'Token guardado · escribe uno nuevo para reemplazarlo'
      : 'pega el token (no se muestra de vuelta)';

    if (data.configured) {
      const origin = data.tokenFromEnv ? 'variables de entorno' : 'este equipo';
      showSettingsStatus(`<span class="ok">✓ Clef-flash directo configurado</span> · cuenta <code>${data.accountId}</code> · token desde ${origin}`);
    } else {
      showSettingsStatus('<span class="bad">Clef-flash directo sin configurar</span> · guarda tu Account ID y tu API Token.');
    }
  } catch (error) {
    showSettingsStatus(`<span class="bad">${error.message}</span>`);
  }
}

$('#settings-form').addEventListener('submit', async (event) => {
  event.preventDefault();
  const button = $('.primary', event.currentTarget);

  setBusy(button, true);
  try {
    const data = await api('/api/settings', {
      cfAccountId: $('#cf-account').value,
      cfToken: $('#cf-token').value,
    });
    $('#cf-token').value = '';
    $('#cf-token').placeholder = data.hasToken ? 'Token guardado · escribe uno nuevo para reemplazarlo' : 'pega el token';
    showSettingsStatus(
      data.configured
        ? `<span class="ok">✓ Credenciales guardadas</span> · cuenta <code>${data.accountId}</code>. Pulsa «Probar conexión».`
        : '<span class="bad">Falta el Account ID o el token.</span>',
    );
    checkHealth();
  } catch (error) {
    showSettingsStatus(`<span class="bad">${error.message}</span>`);
  } finally {
    setBusy(button, false);
  }
});

$('#test-clef').addEventListener('click', async (event) => {
  const button = event.currentTarget;
  button.disabled = true;
  button.textContent = 'Probando…';
  try {
    const data = await api('/api/settings/test', {});
    showSettingsStatus(
      `<span class="ok">✓ Conexión correcta</span> · ${data.model} · ${ms(data.latencyMs)}`,
    );
    checkHealth();
  } catch (error) {
    showSettingsStatus(`<span class="bad">✗ ${error.message}</span>`);
  } finally {
    button.disabled = false;
    button.textContent = 'Probar conexión';
  }
});

/* ------------------------------------------------------------------ */
/* Arranque                                                            */
/* ------------------------------------------------------------------ */

applyProvider('jev');
checkHealth();
loadHistory();
loadSettings();
autosize(chatInput);
