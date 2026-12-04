import { useCallback, useEffect, useRef, useState } from 'react';
import { chunkElements, IMAGE_CHUNK_CHARS, MAX_APPEND_POINTS, MAX_POINTS, round4, WB_COLORS } from '../lib/dataProtocol';
import { BOARD_H, BOARD_W, hitTest, newId, translateElement } from '../lib/whiteboardModel';
import { loadImage, prepareImage } from '../lib/imageUtils';

/**
 * useWhiteboard — Estado y sincronización de la pizarra colaborativa.
 *
 * - Los elementos viven en un Map (id → elemento) que ambos participantes mantienen iguales
 *   mediante operaciones pequeñas: add, append (trazos a mano alzada), update, remove y clear.
 * - Deshacer/rehacer solo afecta a las acciones propias (como en Excalidraw o tldraw).
 * - Al (re)conectarse, ambos envían su tablero completo y se fusionan por id.
 * - El cursor y el puntero láser del otro participante son efímeros: no se guardan.
 * - Las imágenes pegadas (Ctrl+V) viajan aparte, en partes ('wb:imgdata'), y el elemento
 *   de la pizarra solo guarda su posición y una referencia a esos datos.
 */

const MAX_IMAGES = 40;

const APPEND_FLUSH_MS = 40;
const SHAPE_FLUSH_MS = 50;
const CURSOR_FLUSH_MS = 50;
const LASER_FADE_MS = 900;
const SHAPES = new Set(['line', 'arrow', 'rect', 'ellipse']);

export function useWhiteboard({ send, subscribe }) {
  const elementsRef = useRef(new Map());
  const [version, setVersion] = useState(0);
  const [history, setHistory] = useState({ undo: 0, redo: 0 });
  const [remoteCursor, setRemoteCursor] = useState(null);

  const undoRef = useRef([]);
  const redoRef = useRef([]);
  const strokeRef = useRef(null); // trazo en curso
  const pendingPtsRef = useRef([]);
  const flushTimerRef = useRef(null);
  const shapeTimerRef = useRef(0);
  const cursorTimerRef = useRef(0);
  const laserTimerRef = useRef(0);
  const erasedRef = useRef([]);
  const syncBufferRef = useRef([]);
  const laserRef = useRef({ local: [], remote: [] });
  const imagesRef = useRef(new Map()); // id → { img, mime, base64 }
  const incomingImagesRef = useRef(new Map()); // id → { mime, parts, chunks[] }
  const dragRef = useRef(null); // elemento que se está moviendo: { id, origin, before }
  const dragTimerRef = useRef(0);

  const bump = useCallback(() => setVersion((v) => v + 1), []);
  const syncHistory = () => setHistory({ undo: undoRef.current.length, redo: redoRef.current.length });

  const pushUndo = (entry) => {
    undoRef.current.push(entry);
    if (undoRef.current.length > 200) undoRef.current.shift();
    redoRef.current = [];
    syncHistory();
  };

  const sendImageData = useCallback(
    (id, { mime, base64 }) => {
      const parts = Math.ceil(base64.length / IMAGE_CHUNK_CHARS);
      for (let part = 0; part < parts; part += 1) {
        send('wb:imgdata', { id, mime, part, parts, data: base64.slice(part * IMAGE_CHUNK_CHARS, (part + 1) * IMAGE_CHUNK_CHARS) });
      }
    },
    [send]
  );

  /* --------------------------- Operaciones remotas --------------------------- */

  useEffect(
    () =>
      subscribe((msg) => {
        const map = elementsRef.current;
        switch (msg.type) {
          case '__open': {
            // Primero los datos de las imágenes en uso, luego los elementos
            const used = new Set([...map.values()].filter((el) => el.t === 'img').map((el) => el.im));
            used.forEach((id) => {
              const image = imagesRef.current.get(id);
              if (image) sendImageData(id, image);
            });
            const chunks = chunkElements([...map.values()]);
            const parts = Math.max(1, chunks.length);
            for (let part = 0; part < parts; part += 1) send('wb:sync', { part, parts, els: chunks[part] || [] });
            break;
          }
          case 'wb:add':
          case 'wb:update':
            map.set(msg.el.id, msg.el);
            bump();
            break;
          case 'wb:append': {
            const el = map.get(msg.id);
            if (el && el.p.length / 2 + msg.pts.length / 2 <= MAX_POINTS) {
              map.set(msg.id, { ...el, p: el.p.concat(msg.pts) });
              bump();
            }
            break;
          }
          case 'wb:remove':
            msg.ids.forEach((id) => map.delete(id));
            bump();
            break;
          case 'wb:clear':
            map.clear();
            bump();
            break;
          case 'wb:sync':
            if (msg.part === 0) syncBufferRef.current = [];
            syncBufferRef.current.push(...msg.els);
            if (msg.part === msg.parts - 1) {
              // Fusión por id: se agrega lo que falta sin borrar lo propio
              syncBufferRef.current.forEach((el) => {
                if (!map.has(el.id)) map.set(el.id, el);
              });
              syncBufferRef.current = [];
              bump();
            }
            break;
          case 'wb:imgdata': {
            if (imagesRef.current.has(msg.id) || imagesRef.current.size >= MAX_IMAGES) break;
            const incoming = incomingImagesRef.current;
            const entry = incoming.get(msg.id) || { mime: msg.mime, parts: msg.parts, chunks: [] };
            if (entry.parts !== msg.parts || entry.mime !== msg.mime) break;
            entry.chunks[msg.part] = msg.data;
            incoming.set(msg.id, entry);
            if (entry.chunks.filter(Boolean).length === entry.parts) {
              incoming.delete(msg.id);
              const base64 = entry.chunks.join('');
              loadImage(entry.mime, base64)
                .then((img) => {
                  imagesRef.current.set(msg.id, { img, mime: entry.mime, base64 });
                  bump();
                })
                .catch(() => {});
            }
            break;
          }
          case 'wb:cursor':
            setRemoteCursor(msg.hide ? null : { x: msg.x, y: msg.y, at: Date.now() });
            break;
          case 'wb:laser':
            laserRef.current.remote.push({ x: msg.x, y: msg.y, t: performance.now() });
            setRemoteCursor({ x: msg.x, y: msg.y, at: Date.now() });
            break;
          default:
            break;
        }
      }),
    [subscribe, send, bump, sendImageData]
  );

  // El cursor remoto se oculta tras 4 s sin movimiento
  useEffect(() => {
    if (!remoteCursor) return undefined;
    const t = setTimeout(() => setRemoteCursor(null), 4000);
    return () => clearTimeout(t);
  }, [remoteCursor]);

  /* ------------------------------ Trazo propio ------------------------------ */

  const flushAppend = useCallback(() => {
    clearTimeout(flushTimerRef.current);
    flushTimerRef.current = null;
    const stroke = strokeRef.current;
    const pts = pendingPtsRef.current;
    pendingPtsRef.current = [];
    if (!stroke || !pts.length) return;
    for (let i = 0; i < pts.length; i += MAX_APPEND_POINTS * 2) {
      send('wb:append', { id: stroke.id, pts: pts.slice(i, i + MAX_APPEND_POINTS * 2) });
    }
  }, [send]);

  const begin = useCallback(
    ({ tool, color, width, x, y }) => {
      pendingPtsRef.current = [];
      const el = { id: newId(), t: tool, c: color, w: width, p: [round4(x), round4(y)] };
      if (SHAPES.has(tool)) el.p.push(round4(x), round4(y));
      elementsRef.current.set(el.id, el);
      strokeRef.current = { id: el.id, tool, origin: [x, y] };
      send('wb:add', { el });
      bump();
    },
    [send, bump]
  );

  const move = useCallback(
    ({ x, y, shift }) => {
      const stroke = strokeRef.current;
      if (!stroke) return;
      const map = elementsRef.current;
      const el = map.get(stroke.id);
      if (!el) return;

      if (stroke.tool === 'pen' || stroke.tool === 'hl') {
        const lx = el.p[el.p.length - 2];
        const ly = el.p[el.p.length - 1];
        if (Math.hypot((x - lx) * BOARD_W, (y - ly) * BOARD_H) < 2) return; // ignora micro-movimientos
        const pt = [round4(x), round4(y)];
        if (el.p.length / 2 >= MAX_POINTS) {
          // Trazo muy largo: se cierra y continúa en uno nuevo sin que el usuario lo note
          flushAppend();
          pushUndo({ kind: 'add', el: map.get(stroke.id) });
          const next = { ...el, id: newId(), p: [lx, ly, ...pt] };
          map.set(next.id, next);
          strokeRef.current = { ...stroke, id: next.id };
          send('wb:add', { el: next });
        } else {
          map.set(el.id, { ...el, p: el.p.concat(pt) });
          pendingPtsRef.current.push(...pt);
          if (pendingPtsRef.current.length >= MAX_APPEND_POINTS) flushAppend();
          else if (!flushTimerRef.current) flushTimerRef.current = setTimeout(flushAppend, APPEND_FLUSH_MS);
        }
        bump();
        return;
      }

      if (SHAPES.has(stroke.tool)) {
        let [x2, y2] = [x, y];
        const [ox, oy] = stroke.origin;
        if (shift) {
          // Mayúsculas: cuadrado/círculo perfecto o línea en múltiplos de 45°
          const dx = (x - ox) * BOARD_W;
          const dy = (y - oy) * BOARD_H;
          if (stroke.tool === 'rect' || stroke.tool === 'ellipse') {
            const d = Math.max(Math.abs(dx), Math.abs(dy));
            x2 = ox + (Math.sign(dx) * d) / BOARD_W;
            y2 = oy + (Math.sign(dy) * d) / BOARD_H;
          } else {
            const angle = Math.round(Math.atan2(dy, dx) / (Math.PI / 4)) * (Math.PI / 4);
            const len = Math.hypot(dx, dy);
            x2 = ox + (Math.cos(angle) * len) / BOARD_W;
            y2 = oy + (Math.sin(angle) * len) / BOARD_H;
          }
        }
        const next = { ...el, p: [el.p[0], el.p[1], round4(x2), round4(y2)] };
        map.set(el.id, next);
        const now = performance.now();
        if (now - shapeTimerRef.current > SHAPE_FLUSH_MS) {
          shapeTimerRef.current = now;
          send('wb:update', { el: next });
        }
        bump();
      }
    },
    [send, bump, flushAppend]
  );

  const end = useCallback(() => {
    const stroke = strokeRef.current;
    if (!stroke) return;
    flushAppend(); // envía los últimos puntos ANTES de cerrar el trazo
    strokeRef.current = null;
    const el = elementsRef.current.get(stroke.id);
    if (!el) return;
    if (SHAPES.has(stroke.tool)) {
      const tiny = Math.hypot((el.p[2] - el.p[0]) * BOARD_W, (el.p[3] - el.p[1]) * BOARD_H) < 4;
      if (tiny) {
        // Un clic sin arrastrar no crea una forma vacía
        elementsRef.current.delete(el.id);
        send('wb:remove', { ids: [el.id] });
        bump();
        return;
      }
      send('wb:update', { el });
    }
    pushUndo({ kind: 'add', el });
  }, [send, bump, flushAppend]);

  /* ---------------------------- Texto y notas ---------------------------- */

  const addTextElement = useCallback(
    ({ tool, color, width, x, y, text }) => {
      const clean = String(text || '').slice(0, 500);
      if (tool === 'text' && !clean.trim()) return;
      const el = { id: newId(), t: tool, c: color, w: width, p: [round4(x), round4(y)], tx: clean };
      elementsRef.current.set(el.id, el);
      send('wb:add', { el });
      pushUndo({ kind: 'add', el });
      bump();
    },
    [send, bump]
  );

  /* ---------------------------- Imágenes (Ctrl+V) ---------------------------- */

  const pasteImage = useCallback(
    async ({ file, x = 0.5, y = 0.5 }) => {
      if (imagesRef.current.size >= MAX_IMAGES) throw new Error('La pizarra ya tiene demasiadas imágenes.');
      const prepared = await prepareImage(file);
      const img = await loadImage(prepared.mime, prepared.base64);
      const imageId = newId();
      imagesRef.current.set(imageId, { img, mime: prepared.mime, base64: prepared.base64 });
      sendImageData(imageId, prepared);

      // Tamaño inicial: hasta 40 % del ancho y 50 % del alto del tablero, sin deformar
      const maxW = BOARD_W * 0.4;
      const maxH = BOARD_H * 0.5;
      const scale = Math.min(maxW / prepared.width, maxH / prepared.height, 1);
      const w = (prepared.width * scale) / BOARD_W;
      const h = (prepared.height * scale) / BOARD_H;
      const x0 = Math.min(Math.max(0, x - w / 2), 1 - w);
      const y0 = Math.min(Math.max(0, y - h / 2), 1 - h);
      const el = { id: newId(), t: 'img', c: WB_COLORS[0], w: 1, p: [round4(x0), round4(y0), round4(x0 + w), round4(y0 + h)], im: imageId };
      elementsRef.current.set(el.id, el);
      send('wb:add', { el });
      pushUndo({ kind: 'add', el });
      bump();
    },
    [send, bump, sendImageData]
  );

  /* ------------------------ Seleccionar, mover y editar ------------------------ */

  /** Id del elemento visible más arriba bajo el punto (o null). */
  const elementAt = useCallback(({ x, y }) => {
    const X = x * BOARD_W;
    const Y = y * BOARD_H;
    const els = [...elementsRef.current.values()];
    for (let i = els.length - 1; i >= 0; i -= 1) {
      if (hitTest(els[i], X, Y, 8)) return els[i].id;
    }
    return null;
  }, []);

  const beginDrag = useCallback(
    ({ x, y }) => {
      const id = elementAt({ x, y });
      dragRef.current = id ? { id, origin: [x, y], before: elementsRef.current.get(id) } : null;
      return id;
    },
    [elementAt]
  );

  const drag = useCallback(
    ({ x, y }) => {
      const current = dragRef.current;
      if (!current) return;
      if (!elementsRef.current.has(current.id)) {
        // El otro participante lo borró mientras se arrastraba
        dragRef.current = null;
        return;
      }
      const next = translateElement(current.before, x - current.origin[0], y - current.origin[1]);
      elementsRef.current.set(current.id, next);
      const now = performance.now();
      if (now - dragTimerRef.current > SHAPE_FLUSH_MS) {
        dragTimerRef.current = now;
        send('wb:update', { el: next });
      }
      bump();
    },
    [send, bump]
  );

  const endDrag = useCallback(() => {
    const current = dragRef.current;
    dragRef.current = null;
    if (!current) return;
    const after = elementsRef.current.get(current.id);
    if (!after || after.p.every((v, i) => v === current.before.p[i])) return; // clic sin mover
    send('wb:update', { el: after }); // posición final exacta
    pushUndo({ kind: 'update', before: current.before, after });
  }, [send]);

  const removeElements = useCallback(
    (ids) => {
      const els = ids.map((id) => elementsRef.current.get(id)).filter(Boolean);
      if (!els.length) return;
      els.forEach((el) => elementsRef.current.delete(el.id));
      send('wb:remove', { ids: els.map((el) => el.id) });
      pushUndo({ kind: 'remove', els });
      bump();
    },
    [send, bump]
  );

  /** Cambia el texto de un texto o nota existente (doble clic con la herramienta Seleccionar). */
  const updateText = useCallback(
    (id, text) => {
      const el = elementsRef.current.get(id);
      if (!el) return;
      const clean = String(text || '').slice(0, 500);
      if (el.t === 'text' && !clean.trim()) {
        removeElements([id]); // un texto vacío se elimina
        return;
      }
      if (clean === el.tx) return;
      const after = { ...el, tx: clean };
      elementsRef.current.set(id, after);
      send('wb:update', { el: after });
      pushUndo({ kind: 'update', before: el, after });
      bump();
    },
    [send, bump, removeElements]
  );

  /* -------------------------------- Borrador ------------------------------- */

  const eraseAt = useCallback(
    ({ x, y }) => {
      const map = elementsRef.current;
      const X = x * BOARD_W;
      const Y = y * BOARD_H;
      const hits = [...map.values()].reverse().filter((el) => hitTest(el, X, Y, 8));
      if (!hits.length) return;
      hits.forEach((el) => map.delete(el.id));
      erasedRef.current.push(...hits);
      send('wb:remove', { ids: hits.map((el) => el.id) });
      bump();
    },
    [send, bump]
  );

  const endErase = useCallback(() => {
    if (erasedRef.current.length) pushUndo({ kind: 'remove', els: erasedRef.current });
    erasedRef.current = [];
  }, []);

  /* ------------------------------ Deshacer / rehacer ------------------------------ */

  const applyAdd = (els) => {
    els.forEach((el) => {
      elementsRef.current.set(el.id, el);
      send('wb:add', { el });
    });
  };
  const applyRemove = (els) => {
    const ids = els.map((el) => el.id).filter((id) => elementsRef.current.has(id));
    ids.forEach((id) => elementsRef.current.delete(id));
    if (ids.length) send('wb:remove', { ids });
  };
  const applyUpdate = (el) => {
    if (!elementsRef.current.has(el.id)) return; // ya no existe: no se revive
    elementsRef.current.set(el.id, el);
    send('wb:update', { el });
  };

  const undo = useCallback(() => {
    const entry = undoRef.current.pop();
    if (!entry) return;
    if (entry.kind === 'add') {
      // Se guarda su estado actual (p. ej. si se movió) para que Rehacer lo devuelva igual
      const current = elementsRef.current.get(entry.el.id);
      if (current) entry.el = current;
      applyRemove([entry.el]);
    } else if (entry.kind === 'update') applyUpdate(entry.before);
    else applyAdd(entry.els);
    redoRef.current.push(entry);
    syncHistory();
    bump();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [send, bump]);

  const redo = useCallback(() => {
    const entry = redoRef.current.pop();
    if (!entry) return;
    if (entry.kind === 'add') applyAdd([entry.el]);
    else if (entry.kind === 'update') applyUpdate(entry.after);
    else applyRemove(entry.els);
    undoRef.current.push(entry);
    syncHistory();
    bump();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [send, bump]);

  const clear = useCallback(() => {
    const all = [...elementsRef.current.values()];
    if (!all.length) return;
    elementsRef.current.clear();
    send('wb:clear');
    pushUndo({ kind: 'remove', els: all });
    bump();
  }, [send, bump]);

  /* -------------------------- Presencia: cursor y láser -------------------------- */

  const moveCursor = useCallback(
    ({ x, y }) => {
      const now = performance.now();
      if (now - cursorTimerRef.current < CURSOR_FLUSH_MS) return;
      cursorTimerRef.current = now;
      send('wb:cursor', { x: round4(x), y: round4(y) });
    },
    [send]
  );

  const hideCursor = useCallback(() => send('wb:cursor', { hide: true }), [send]);

  const laser = useCallback(
    ({ x, y }) => {
      const now = performance.now();
      laserRef.current.local.push({ x, y, t: now });
      if (now - laserTimerRef.current >= 30) {
        laserTimerRef.current = now;
        send('wb:laser', { x: round4(x), y: round4(y) });
      }
    },
    [send]
  );

  /** Devuelve los rastros de láser vigentes (y descarta los que ya se desvanecieron). */
  const getLaserTrails = useCallback(() => {
    const now = performance.now();
    const trails = laserRef.current;
    trails.local = trails.local.filter((p) => now - p.t < LASER_FADE_MS);
    trails.remote = trails.remote.filter((p) => now - p.t < LASER_FADE_MS);
    return { local: trails.local, remote: trails.remote, now, fadeMs: LASER_FADE_MS };
  }, []);

  return {
    version,
    images: new Map([...imagesRef.current].map(([id, v]) => [id, v.img])),
    getElements: () => [...elementsRef.current.values()],
    getElement: (id) => (id ? elementsRef.current.get(id) || null : null),
    elementAt,
    beginDrag,
    drag,
    endDrag,
    updateText,
    removeElements,
    pasteImage,
    count: elementsRef.current.size,
    canUndo: history.undo > 0,
    canRedo: history.redo > 0,
    remoteCursor,
    begin,
    move,
    end,
    addTextElement,
    eraseAt,
    endErase,
    undo,
    redo,
    clear,
    moveCursor,
    hideCursor,
    laser,
    getLaserTrails,
  };
}
