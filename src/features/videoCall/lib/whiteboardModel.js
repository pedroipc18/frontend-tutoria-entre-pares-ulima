/**
 * Modelo de la pizarra: funciones puras de dibujo, medición y detección de impacto.
 *
 * El tablero es un lienzo virtual de 1600 × 1000 unidades (16:10). Los elementos guardan sus
 * puntos normalizados (0–1) para que se vean idénticos en cualquier pantalla; aquí se
 * convierten a unidades del tablero y luego a píxeles.
 */

export const BOARD_W = 1600;
export const BOARD_H = 1000;
export const BOARD_RATIO = BOARD_W / BOARD_H;

// Grosor por herramienta y nivel (1 fino, 2 medio, 3 grueso), en unidades del tablero
const STROKE = {
  pen: [0, 3, 6, 11],
  hl: [0, 18, 28, 40],
  line: [0, 3, 5, 8],
  arrow: [0, 3, 5, 8],
  rect: [0, 3, 5, 8],
  ellipse: [0, 3, 5, 8],
};
const FONT = { text: [0, 24, 34, 50], note: [0, 22, 26, 32] };
export const NOTE_W = 230;
export const NOTE_H = 170;
const NOTE_PAD = 16;

export const NOTE_FILL = {
  '#1C1B2E': '#FFF1A8',
  '#3B3596': '#E3E0FA',
  '#2563A8': '#D9E9FA',
  '#1E7F4D': '#D9F0E1',
  '#C2362F': '#FADCD9',
  '#D98A1F': '#FDE6C4',
};
const NOTE_INK = '#2A2838';
const FONT_FAMILY = '"Source Sans 3", system-ui, sans-serif';

export const strokeWidth = (el) => (STROKE[el.t] ? STROKE[el.t][el.w] : 0);
export const fontSize = (el) => (FONT[el.t] ? FONT[el.t][el.w] : 24);

export function newId() {
  return `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 8)}`;
}

/* ------------------------------- Dibujo ---------------------------------- */

function toPx(el, W, H) {
  const out = [];
  for (let i = 0; i < el.p.length; i += 2) out.push([el.p[i] * W, el.p[i + 1] * H]);
  return out;
}

function smoothPath(ctx, pts) {
  ctx.beginPath();
  if (pts.length === 1) {
    ctx.moveTo(pts[0][0], pts[0][1]);
    ctx.lineTo(pts[0][0] + 0.01, pts[0][1]);
    return;
  }
  ctx.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i < pts.length - 1; i += 1) {
    const mx = (pts[i][0] + pts[i + 1][0]) / 2;
    const my = (pts[i][1] + pts[i + 1][1]) / 2;
    ctx.quadraticCurveTo(pts[i][0], pts[i][1], mx, my);
  }
  const last = pts[pts.length - 1];
  ctx.lineTo(last[0], last[1]);
}

function wrapLines(ctx, text, maxWidth) {
  const out = [];
  String(text || '')
    .split('\n')
    .forEach((paragraph) => {
      const words = paragraph.split(/\s+/);
      let line = '';
      words.forEach((word) => {
        const test = line ? `${line} ${word}` : word;
        if (ctx.measureText(test).width > maxWidth && line) {
          out.push(line);
          line = word;
        } else {
          line = test;
        }
      });
      out.push(line);
    });
  return out;
}

export function drawElement(ctx, el, W, H, images) {
  const k = W / BOARD_W; // unidades del tablero → píxeles
  const pts = toPx(el, W, H);
  ctx.save();
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.strokeStyle = el.c;
  ctx.fillStyle = el.c;
  ctx.lineWidth = Math.max(1, strokeWidth(el) * k);

  switch (el.t) {
    case 'pen':
      smoothPath(ctx, pts);
      ctx.stroke();
      break;
    case 'hl':
      ctx.globalAlpha = 0.32;
      smoothPath(ctx, pts);
      ctx.stroke();
      break;
    case 'line':
    case 'arrow': {
      const [a, b] = [pts[0], pts[pts.length - 1]];
      ctx.beginPath();
      ctx.moveTo(a[0], a[1]);
      ctx.lineTo(b[0], b[1]);
      ctx.stroke();
      if (el.t === 'arrow') {
        const angle = Math.atan2(b[1] - a[1], b[0] - a[0]);
        const head = Math.max(14, strokeWidth(el) * 4.2) * k;
        ctx.beginPath();
        ctx.moveTo(b[0] - head * Math.cos(angle - 0.45), b[1] - head * Math.sin(angle - 0.45));
        ctx.lineTo(b[0], b[1]);
        ctx.lineTo(b[0] - head * Math.cos(angle + 0.45), b[1] - head * Math.sin(angle + 0.45));
        ctx.stroke();
      }
      break;
    }
    case 'rect': {
      const [a, b] = [pts[0], pts[pts.length - 1]];
      const x = Math.min(a[0], b[0]);
      const y = Math.min(a[1], b[1]);
      const w = Math.abs(b[0] - a[0]);
      const h = Math.abs(b[1] - a[1]);
      ctx.beginPath();
      if (ctx.roundRect) ctx.roundRect(x, y, w, h, Math.min(10 * k, w / 2, h / 2));
      else ctx.rect(x, y, w, h);
      ctx.stroke();
      break;
    }
    case 'ellipse': {
      const [a, b] = [pts[0], pts[pts.length - 1]];
      ctx.beginPath();
      ctx.ellipse((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, Math.abs(b[0] - a[0]) / 2, Math.abs(b[1] - a[1]) / 2, 0, 0, Math.PI * 2);
      ctx.stroke();
      break;
    }
    case 'text': {
      const size = fontSize(el) * k;
      ctx.font = `600 ${size}px ${FONT_FAMILY}`;
      ctx.textBaseline = 'top';
      String(el.tx || '')
        .split('\n')
        .forEach((line, i) => ctx.fillText(line, pts[0][0], pts[0][1] + i * size * 1.22));
      break;
    }
    case 'img': {
      const [a, b] = [pts[0], pts[pts.length - 1]];
      const x = Math.min(a[0], b[0]);
      const y = Math.min(a[1], b[1]);
      const w = Math.abs(b[0] - a[0]);
      const h = Math.abs(b[1] - a[1]);
      const img = images?.get(el.im);
      if (img) {
        ctx.drawImage(img, x, y, w, h);
        ctx.strokeStyle = 'rgba(28,27,46,0.12)';
        ctx.lineWidth = Math.max(1, k);
        ctx.strokeRect(x, y, w, h);
      } else {
        // Mientras llegan los datos de la imagen
        ctx.fillStyle = '#F1F0F8';
        ctx.fillRect(x, y, w, h);
        ctx.setLineDash([6 * k, 6 * k]);
        ctx.strokeStyle = '#B9B6D6';
        ctx.lineWidth = Math.max(1, 1.5 * k);
        ctx.strokeRect(x, y, w, h);
        ctx.setLineDash([]);
        ctx.fillStyle = '#6E6C82';
        ctx.font = `600 ${18 * k}px ${FONT_FAMILY}`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('Cargando imagen…', x + w / 2, y + h / 2);
      }
      break;
    }
    case 'note': {
      const [x, y] = pts[0];
      const w = NOTE_W * k;
      const h = NOTE_H * k;
      ctx.shadowColor = 'rgba(28,27,46,0.18)';
      ctx.shadowBlur = 10 * k;
      ctx.shadowOffsetY = 4 * k;
      ctx.fillStyle = NOTE_FILL[el.c] || NOTE_FILL['#1C1B2E'];
      ctx.beginPath();
      if (ctx.roundRect) ctx.roundRect(x, y, w, h, 6 * k);
      else ctx.rect(x, y, w, h);
      ctx.fill();
      ctx.shadowColor = 'transparent';
      const size = fontSize(el) * k;
      ctx.font = `600 ${size}px ${FONT_FAMILY}`;
      ctx.fillStyle = NOTE_INK;
      ctx.textBaseline = 'top';
      const lines = wrapLines(ctx, el.tx, w - NOTE_PAD * 2 * k);
      const maxLines = Math.floor((h - NOTE_PAD * 2 * k) / (size * 1.22));
      lines.slice(0, maxLines).forEach((line, i) => ctx.fillText(line, x + NOTE_PAD * k, y + NOTE_PAD * k + i * size * 1.22));
      break;
    }
    default:
      break;
  }
  ctx.restore();
}

export function drawAll(ctx, elements, W, H, images) {
  elements.forEach((el) => drawElement(ctx, el, W, H, images));
}

/** Exporta el tablero a PNG (fondo blanco, 2× de resolución). */
export function exportPng(elements, images, scale = 1.5) {
  const canvas = document.createElement('canvas');
  canvas.width = BOARD_W * scale;
  canvas.height = BOARD_H * scale;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  drawAll(ctx, elements, canvas.width, canvas.height, images);
  return canvas.toDataURL('image/png');
}

/* ------------------------- Medidas y desplazamiento ------------------------ */

let measureCtx = null;

/** Ancho real de una línea de texto, en unidades del tablero (con respaldo aproximado). */
function textLineWidth(text, size) {
  if (typeof document !== 'undefined' && !measureCtx) measureCtx = document.createElement('canvas').getContext('2d');
  if (!measureCtx) return text.length * size * 0.55;
  measureCtx.font = `600 ${size}px ${FONT_FAMILY}`;
  return measureCtx.measureText(text).width;
}

/** Rectángulo que ocupa un elemento, en unidades del tablero: { x, y, w, h }. */
export function boundsOf(el) {
  const xs = [];
  const ys = [];
  for (let i = 0; i < el.p.length; i += 2) {
    xs.push(el.p[i] * BOARD_W);
    ys.push(el.p[i + 1] * BOARD_H);
  }
  if (el.t === 'text') {
    const size = fontSize(el);
    const lines = String(el.tx || '').split('\n');
    const w = Math.max(size * 0.6, ...lines.map((line) => textLineWidth(line, size)));
    return { x: xs[0], y: ys[0], w, h: lines.length * size * 1.22 };
  }
  if (el.t === 'note') return { x: xs[0], y: ys[0], w: NOTE_W, h: NOTE_H };
  const pad = strokeWidth(el) / 2;
  const x = Math.min(...xs) - pad;
  const y = Math.min(...ys) - pad;
  return { x, y, w: Math.max(...xs) + pad - x, h: Math.max(...ys) + pad - y };
}

const round4 = (n) => Math.round(n * 10000) / 10000;

/**
 * Desplaza un elemento (dx, dy en coordenadas normalizadas 0–1) sin que salga de la hoja:
 * el movimiento se recorta en el borde, como al dibujar.
 */
export function translateElement(el, dx, dy) {
  let minX = Infinity;
  let maxX = -Infinity;
  let minY = Infinity;
  let maxY = -Infinity;
  for (let i = 0; i < el.p.length; i += 2) {
    minX = Math.min(minX, el.p[i]);
    maxX = Math.max(maxX, el.p[i]);
    minY = Math.min(minY, el.p[i + 1]);
    maxY = Math.max(maxY, el.p[i + 1]);
  }
  if (el.t === 'note') {
    // La nota ocupa un tamaño fijo a partir de su esquina superior izquierda
    maxX = minX + NOTE_W / BOARD_W;
    maxY = minY + NOTE_H / BOARD_H;
  }
  const cdx = Math.min(Math.max(dx, -minX), 1 - maxX);
  const cdy = Math.min(Math.max(dy, -minY), 1 - maxY);
  return { ...el, p: el.p.map((v, i) => round4(v + (i % 2 === 0 ? cdx : cdy))) };
}

/* --------------------------- Detección de impacto -------------------------- */

function distToSegment(px, py, ax, ay, bx, by) {
  const dx = bx - ax;
  const dy = by - ay;
  const len = dx * dx + dy * dy;
  const t = len ? Math.max(0, Math.min(1, ((px - ax) * dx + (py - ay) * dy) / len)) : 0;
  return Math.hypot(px - (ax + t * dx), py - (ay + t * dy));
}

/** ¿El punto (X, Y), en unidades del tablero, toca el elemento? */
export function hitTest(el, X, Y, tolerance = 10) {
  const P = [];
  for (let i = 0; i < el.p.length; i += 2) P.push([el.p[i] * BOARD_W, el.p[i + 1] * BOARD_H]);
  const tol = tolerance + strokeWidth(el) / 2;

  switch (el.t) {
    case 'pen':
    case 'hl':
    case 'line':
    case 'arrow': {
      if (P.length === 1) return Math.hypot(X - P[0][0], Y - P[0][1]) <= tol;
      const segs = el.t === 'line' || el.t === 'arrow' ? [[P[0], P[P.length - 1]]] : P.slice(1).map((p, i) => [P[i], p]);
      return segs.some(([a, b]) => distToSegment(X, Y, a[0], a[1], b[0], b[1]) <= tol);
    }
    case 'rect':
    case 'ellipse':
    case 'img': {
      const [a, b] = [P[0], P[P.length - 1]];
      return X >= Math.min(a[0], b[0]) - tol && X <= Math.max(a[0], b[0]) + tol && Y >= Math.min(a[1], b[1]) - tol && Y <= Math.max(a[1], b[1]) + tol;
    }
    case 'text': {
      const { w, h } = boundsOf(el);
      return X >= P[0][0] - tol && X <= P[0][0] + w + tol && Y >= P[0][1] - tol && Y <= P[0][1] + h + tol;
    }
    case 'note':
      return X >= P[0][0] && X <= P[0][0] + NOTE_W && Y >= P[0][1] && Y <= P[0][1] + NOTE_H;
    default:
      return false;
  }
}
