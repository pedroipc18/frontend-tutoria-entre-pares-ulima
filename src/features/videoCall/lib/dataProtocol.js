/**
 * Protocolo del canal de datos P2P de la sala.
 *
 * Todo mensaje que llega del otro navegador se trata como NO confiable: se valida su tipo,
 * se limita su tamaño y se reconstruye solo con los campos esperados (listas blancas).
 * Un mensaje inválido se descarta sin afectar la llamada.
 */

export const MAX_MESSAGE_BYTES = 64 * 1024;
export const MAX_CHAT_LENGTH = 2000;
export const MAX_CAPTION_LENGTH = 500;
export const MAX_TEXT_LENGTH = 500;
export const MAX_POINTS = 1500; // por elemento (pares x,y)
export const MAX_APPEND_POINTS = 120;
const MAX_REMOVE_IDS = 1000;
const MAX_SYNC_PARTS = 400;
const MAX_SYNC_ELEMENTS = 200;
export const IMAGE_CHUNK_CHARS = 48_000; // base64 por mensaje
const MAX_IMAGE_PARTS = 60; // ≈ 2,8 MB por imagen como máximo
export const IMAGE_MIMES = ['image/jpeg', 'image/png'];

/* ------------------------------- Reacciones ------------------------------- */

export const REACTIONS = ['👍', '👏', '❤️', '😂', '😮', '🎉', '🤔', '🙌'];

/* --------------------------------- Pizarra -------------------------------- */

export const WB_TOOLS = ['pen', 'hl', 'line', 'arrow', 'rect', 'ellipse', 'text', 'note', 'img'];
export const WB_COLORS = ['#1C1B2E', '#3B3596', '#2563A8', '#1E7F4D', '#C2362F', '#D98A1F'];
export const WB_WIDTHS = [1, 2, 3]; // fino, medio, grueso

const isBool = (v) => typeof v === 'boolean';
const isUnit = (v) => typeof v === 'number' && Number.isFinite(v) && v >= -0.05 && v <= 1.05;
const shortText = (v, max) => (typeof v === 'string' ? v.slice(0, max) : '');
const timestamp = (v) => (Number.isFinite(v) ? v : Date.now());
const isId = (v) => typeof v === 'string' && /^[A-Za-z0-9_-]{1,40}$/.test(v);

/** Redondea a 4 decimales para que los mensajes sean compactos. */
export const round4 = (n) => Math.round(n * 10000) / 10000;

function sanitizePoints(points, max) {
  if (!Array.isArray(points) || points.length % 2 !== 0 || points.length > max * 2) return null;
  return points.every(isUnit) ? points.slice() : null;
}

/**
 * Elemento de la pizarra:
 *   { id, t: herramienta, c: color, w: grosor (1-3), p: [x0,y0,x1,y1,...] normalizado 0–1, tx?: texto }
 */
export function sanitizeElement(el) {
  if (!el || typeof el !== 'object') return null;
  const { id, t, c, w, p, tx } = el;
  if (!isId(id) || !WB_TOOLS.includes(t) || !WB_COLORS.includes(c) || !WB_WIDTHS.includes(w)) return null;
  const points = sanitizePoints(p, MAX_POINTS);
  if (!points || points.length < 2) return null;
  const clean = { id, t, c, w, p: points };
  if (t === 'text' || t === 'note') clean.tx = shortText(tx, MAX_TEXT_LENGTH);
  if (t === 'img') {
    // Imagen: rectángulo (4 coordenadas) + referencia a los datos enviados por 'wb:imgdata'
    if (points.length !== 4 || !isId(el.im)) return null;
    clean.im = el.im;
  }
  return clean;
}

const VALIDATORS = {
  media: (m) => ({ mic: isBool(m.mic) && m.mic, cam: isBool(m.cam) && m.cam, screen: isBool(m.screen) && m.screen }),
  hand: (m) => ({ up: m.up === true }),
  reaction: (m) => (REACTIONS.includes(m.emoji) ? { emoji: m.emoji } : null),
  chat: (m) => {
    const text = shortText(m.text, MAX_CHAT_LENGTH).trim();
    if (!text) return null;
    return { id: shortText(m.id, 64) || `${Date.now()}`, text, at: timestamp(m.at) };
  },
  caption: (m) => {
    const text = shortText(m.text, MAX_CAPTION_LENGTH).trim();
    return text ? { text, final: m.final === true, at: timestamp(m.at) } : null;
  },
  'captions:state': (m) => ({ on: m.on === true }),
  'recording:request': () => ({}),
  'recording:cancel': () => ({}),
  'recording:response': (m) => ({ accepted: m.accepted === true }),
  'recording:state': (m) => ({ on: m.on === true }),
  'recording:revoke': () => ({}),
  'board:open': () => ({}),
  'wb:add': (m) => {
    const el = sanitizeElement(m.el);
    return el ? { el } : null;
  },
  'wb:update': (m) => {
    const el = sanitizeElement(m.el);
    return el ? { el } : null;
  },
  'wb:append': (m) => {
    const pts = sanitizePoints(m.pts, MAX_APPEND_POINTS);
    return isId(m.id) && pts && pts.length ? { id: m.id, pts } : null;
  },
  'wb:remove': (m) => {
    if (!Array.isArray(m.ids) || m.ids.length > MAX_REMOVE_IDS || !m.ids.every(isId)) return null;
    return { ids: m.ids.slice() };
  },
  'wb:clear': () => ({}),
  'wb:imgdata': (m) => {
    if (!isId(m.id) || !IMAGE_MIMES.includes(m.mime)) return null;
    if (!Number.isInteger(m.part) || !Number.isInteger(m.parts)) return null;
    if (m.parts < 1 || m.parts > MAX_IMAGE_PARTS || m.part < 0 || m.part >= m.parts) return null;
    if (typeof m.data !== 'string' || !m.data.length || m.data.length > IMAGE_CHUNK_CHARS) return null;
    if (!/^[A-Za-z0-9+/=]+$/.test(m.data)) return null;
    return { id: m.id, mime: m.mime, part: m.part, parts: m.parts, data: m.data };
  },
  'wb:sync': (m) => {
    if (!Number.isInteger(m.part) || !Number.isInteger(m.parts)) return null;
    if (m.parts < 1 || m.parts > MAX_SYNC_PARTS || m.part < 0 || m.part >= m.parts) return null;
    if (!Array.isArray(m.els) || m.els.length > MAX_SYNC_ELEMENTS) return null;
    return { part: m.part, parts: m.parts, els: m.els.map(sanitizeElement).filter(Boolean) };
  },
  'wb:cursor': (m) => (m.hide === true ? { hide: true } : isUnit(m.x) && isUnit(m.y) ? { x: m.x, y: m.y } : null),
  'wb:laser': (m) => (isUnit(m.x) && isUnit(m.y) ? { x: m.x, y: m.y } : null),
};

export function parsePeerMessage(raw) {
  if (typeof raw !== 'string' || raw.length > MAX_MESSAGE_BYTES) return null;
  let msg;
  try {
    msg = JSON.parse(raw);
  } catch {
    return null;
  }
  if (!msg || typeof msg !== 'object') return null;
  const validate = VALIDATORS[msg.type];
  if (!validate) return null;
  const clean = validate(msg);
  return clean ? { type: msg.type, ...clean } : null;
}

/** Divide elementos en bloques que no superen el tamaño máximo de mensaje. */
export function chunkElements(elements, budget = MAX_MESSAGE_BYTES - 4096) {
  const chunks = [];
  let current = [];
  let size = 0;
  elements.forEach((el) => {
    const len = JSON.stringify(el).length + 1;
    if (current.length && (size + len > budget || current.length >= MAX_SYNC_ELEMENTS)) {
      chunks.push(current);
      current = [];
      size = 0;
    }
    current.push(el);
    size += len;
  });
  if (current.length) chunks.push(current);
  return chunks;
}

/* ---------------------------------- Chat ---------------------------------- */

/** Solo se aceptan URL http(s) completas. */
export function safeExternalUrl(text) {
  if (!/^https?:\/\/\S+$/i.test(text)) return null;
  try {
    const url = new URL(text);
    return url.protocol === 'http:' || url.protocol === 'https:' ? url.href : null;
  } catch {
    return null;
  }
}

/** Divide un texto en partes de texto plano y enlaces http(s) válidos. */
export function splitLinks(text) {
  const parts = [];
  let last = 0;
  for (const match of text.matchAll(/https?:\/\/[^\s<>"]+/gi)) {
    const url = safeExternalUrl(match[0]);
    if (!url) continue;
    if (match.index > last) parts.push({ text: text.slice(last, match.index) });
    parts.push({ text: match[0], href: url });
    last = match.index + match[0].length;
  }
  if (last < text.length) parts.push({ text: text.slice(last) });
  return parts;
}
