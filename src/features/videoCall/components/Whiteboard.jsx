import React, { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import {
  ArrowUpRight,
  Circle,
  Crosshair,
  Download,
  Eraser,
  Grid3x3,
  Highlighter,
  Keyboard,
  Minus,
  MousePointer2,
  Pencil,
  Redo2,
  Square,
  StickyNote,
  Trash2,
  Type,
  Undo2,
} from 'lucide-react';
import { ConfirmDialog } from '../../../components/ui';
import { useToast } from '../../../context/ToastContext';
import { WB_COLORS } from '../lib/dataProtocol';
import { BOARD_RATIO, BOARD_W, boundsOf, drawAll, exportPng, fontSize, NOTE_FILL, NOTE_H, NOTE_W } from '../lib/whiteboardModel';
import { useWhiteboard } from '../hooks/useWhiteboard';

/**
 * Pizarra colaborativa en tiempo real (inspirada en Excalidraw y tldraw).
 * Presentación + interacción; el estado y la sincronización viven en useWhiteboard.
 */

const TOOLS = [
  { id: 'select', label: 'Seleccionar y mover', key: 'V', Icon: MousePointer2 },
  { id: 'pen', label: 'Lápiz', key: 'P', Icon: Pencil },
  { id: 'hl', label: 'Resaltador', key: 'H', Icon: Highlighter },
  { id: 'line', label: 'Línea', key: 'L', Icon: Minus },
  { id: 'arrow', label: 'Flecha', key: 'A', Icon: ArrowUpRight },
  { id: 'rect', label: 'Rectángulo', key: 'R', Icon: Square },
  { id: 'ellipse', label: 'Elipse', key: 'O', Icon: Circle },
  { id: 'text', label: 'Texto', key: 'T', Icon: Type },
  { id: 'note', label: 'Nota adhesiva', key: 'N', Icon: StickyNote },
  { id: 'eraser', label: 'Borrador', key: 'E', Icon: Eraser },
  { id: 'laser', label: 'Puntero láser', key: 'K', Icon: Crosshair },
];
const TOOL_BY_KEY = Object.fromEntries(TOOLS.map((t) => [t.key.toLowerCase(), t.id]));
const COLOR_NAMES = ['Tinta', 'Índigo', 'Azul', 'Verde', 'Rojo', 'Ámbar'];
const WIDTH_NAMES = ['Fino', 'Medio', 'Grueso'];
const BACKGROUNDS = {
  dots: { label: 'Puntos', style: { backgroundImage: 'radial-gradient(circle, #D5D3E6 1.2px, transparent 1.3px)', backgroundSize: '22px 22px' } },
  grid: {
    label: 'Cuadrícula',
    style: {
      backgroundImage: 'linear-gradient(#ECEBF5 1px, transparent 1px), linear-gradient(90deg, #ECEBF5 1px, transparent 1px)',
      backgroundSize: '28px 28px',
    },
  },
  plain: { label: 'Liso', style: {} },
};
const BG_ORDER = ['dots', 'grid', 'plain'];
const ERASER_CURSOR =
  "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='22' height='22'%3E%3Ccircle cx='11' cy='11' r='9' fill='white' fill-opacity='.6' stroke='%231C1B2E' stroke-width='1.5'/%3E%3C/svg%3E\") 11 11, auto";

function IconButton({ label, onClick, disabled, active, children, className = '' }) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      aria-label={label}
      aria-pressed={active}
      title={label}
      className={`h-9 w-9 rounded-md flex items-center justify-center transition-colors disabled:opacity-35 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary ${
        active ? 'bg-primary-soft text-primary' : 'text-ink-muted hover:bg-[#F1F0F8] hover:text-ink'
      } ${className}`}
    >
      {children}
    </button>
  );
}

export function Whiteboard({ send, subscribe, active, peerName = 'Participante' }) {
  const board = useWhiteboard({ send, subscribe });
  const toast = useToast();
  const lastPointRef = useRef({ x: 0.5, y: 0.5 });
  const [tool, setTool] = useState('pen');
  const [color, setColor] = useState(WB_COLORS[1]);
  const [width, setWidth] = useState(2);
  const [background, setBackground] = useState('dots');
  const [editor, setEditor] = useState(null); // { tool, x, y, text, editId?, color?, width? }
  const [selectedId, setSelectedId] = useState(null);
  const [hoverId, setHoverId] = useState(null);
  const [confirmClear, setConfirmClear] = useState(false);
  const [showKeys, setShowKeys] = useState(false);
  const [size, setSize] = useState({ w: 0, h: 0 });

  const areaRef = useRef(null);
  const canvasRef = useRef(null);
  const laserCanvasRef = useRef(null);
  const pointerDownRef = useRef(false);
  const editorRef = useRef(null);
  const editorStateRef = useRef(null);
  editorStateRef.current = editor;
  const boardRef = useRef(board);
  boardRef.current = board;
  const toolRef = useRef(tool);
  toolRef.current = tool;
  const selectedIdRef = useRef(selectedId);
  selectedIdRef.current = selectedId;
  const hoverIdRef = useRef(null);

  // Al cambiar de herramienta se suelta la selección
  useEffect(() => {
    if (tool === 'select') return;
    setSelectedId(null);
    setHoverId(null);
    hoverIdRef.current = null;
  }, [tool]);

  /* ------------------------------ Tamaño del tablero ------------------------------ */

  useLayoutEffect(() => {
    const area = areaRef.current;
    if (!area) return undefined;
    const fit = () => {
      // Espacio útil = tamaño del área menos el margen reservado a las barras flotantes
      const cs = getComputedStyle(area);
      const availW = area.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight);
      const availH = area.clientHeight - parseFloat(cs.paddingTop) - parseFloat(cs.paddingBottom);
      const w = Math.max(0, Math.min(availW, availH * BOARD_RATIO));
      setSize({ w: Math.floor(w), h: Math.floor(w / BOARD_RATIO) });
    };
    const ro = new ResizeObserver(fit);
    ro.observe(area);
    fit();
    return () => ro.disconnect();
  }, []);

  /* ------------------------------------ Render ------------------------------------ */

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || !size.w) return;
    const dpr = window.devicePixelRatio || 1;
    const W = Math.round(size.w * dpr);
    const H = Math.round(size.h * dpr);
    if (canvas.width !== W || canvas.height !== H) {
      canvas.width = W;
      canvas.height = H;
    }
    const ctx = canvas.getContext('2d');
    ctx.clearRect(0, 0, W, H);
    // El texto que se está editando no se dibuja: lo muestra el cuadro de edición encima
    const editingId = editor?.editId;
    const elements = board.getElements();
    drawAll(ctx, editingId ? elements.filter((el) => el.id !== editingId) : elements, W, H, board.images);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [board.version, size, editor?.editId]);

  // Puntero láser: rastro que se desvanece (propio en rojo, del otro en ámbar)
  useEffect(() => {
    if (!active) return undefined;
    let raf;
    const loop = () => {
      const canvas = laserCanvasRef.current;
      if (canvas && size.w) {
        const dpr = window.devicePixelRatio || 1;
        const W = Math.round(size.w * dpr);
        const H = Math.round(size.h * dpr);
        if (canvas.width !== W || canvas.height !== H) {
          canvas.width = W;
          canvas.height = H;
        }
        const ctx = canvas.getContext('2d');
        ctx.clearRect(0, 0, W, H);
        const { local, remote, now, fadeMs } = boardRef.current.getLaserTrails();
        [
          [local, '255,77,77'],
          [remote, '224,160,58'],
        ].forEach(([trail, rgb]) => {
          for (let i = 1; i < trail.length; i += 1) {
            const a = trail[i - 1];
            const b = trail[i];
            const life = 1 - (now - b.t) / fadeMs;
            ctx.strokeStyle = `rgba(${rgb},${Math.max(0, life)})`;
            ctx.lineWidth = Math.max(1, 7 * life) * dpr;
            ctx.lineCap = 'round';
            ctx.beginPath();
            ctx.moveTo(a.x * W, a.y * H);
            ctx.lineTo(b.x * W, b.y * H);
            ctx.stroke();
          }
        });
      }
      raf = requestAnimationFrame(loop);
    };
    loop();
    return () => cancelAnimationFrame(raf);
  }, [active, size]);

  /* ------------------------------ Texto y notas ------------------------------ */

  const commitEditor = useCallback(() => {
    const current = editorStateRef.current;
    if (!current) return;
    editorStateRef.current = null;
    if (current.editId) boardRef.current.updateText(current.editId, current.text);
    else boardRef.current.addTextElement({ tool: current.tool, color, width, x: current.x, y: current.y, text: current.text });
    setEditor(null);
  }, [color, width]);

  useEffect(() => {
    if (editor) editorRef.current?.focus();
  }, [editor?.x, editor?.y]); // eslint-disable-line react-hooks/exhaustive-deps

  /* -------------------------------- Puntero -------------------------------- */

  // Se limita al borde de la hoja: al arrastrar fuera, el trazo se detiene en el borde en ambos lados
  const clamp01 = (v) => Math.min(1, Math.max(0, v));
  const pointOf = (event) => {
    const rect = canvasRef.current.getBoundingClientRect();
    return { x: clamp01((event.clientX - rect.left) / rect.width), y: clamp01((event.clientY - rect.top) / rect.height) };
  };

  const onPointerDown = (event) => {
    if (event.button !== 0) return;
    const pt = pointOf(event);
    if (tool === 'select') {
      if (editorStateRef.current) commitEditor();
      const id = board.beginDrag(pt);
      setSelectedId(id);
      if (id) {
        event.currentTarget.setPointerCapture(event.pointerId);
        pointerDownRef.current = true;
      }
      return;
    }
    if (tool === 'text' || tool === 'note') {
      event.preventDefault();
      // Con un texto abierto, el clic fuera solo lo confirma (como en Excalidraw)
      if (editorStateRef.current) {
        commitEditor();
        return;
      }
      const x = tool === 'note' ? Math.min(pt.x, 1 - NOTE_W / BOARD_W) : pt.x;
      const y = tool === 'note' ? Math.min(pt.y, 1 - NOTE_H / (BOARD_W / BOARD_RATIO)) : pt.y;
      setEditor({ tool, x, y, text: '' });
      return;
    }
    event.currentTarget.setPointerCapture(event.pointerId);
    pointerDownRef.current = true;
    if (tool === 'eraser') board.eraseAt(pt);
    else if (tool === 'laser') board.laser(pt);
    else board.begin({ tool, color, width, ...pt });
  };

  const onPointerMove = (event) => {
    const pt = pointOf(event);
    lastPointRef.current = pt;
    board.moveCursor(pt);
    if (!pointerDownRef.current) {
      // Con Seleccionar, el cursor indica qué se puede mover
      if (tool === 'select') {
        const id = board.elementAt(pt);
        if (id !== hoverIdRef.current) {
          hoverIdRef.current = id;
          setHoverId(id);
        }
      }
      return;
    }
    if (tool === 'select') {
      board.drag(pt);
      return;
    }
    // Se aprovechan los eventos intermedios para trazos más suaves
    const events = event.nativeEvent.getCoalescedEvents?.() || [event.nativeEvent];
    events.forEach((e) => {
      const p = pointOf(e);
      if (tool === 'eraser') board.eraseAt(p);
      else if (tool === 'laser') board.laser(p);
      else board.move({ ...p, shift: event.shiftKey });
    });
  };

  const onPointerUp = () => {
    if (!pointerDownRef.current) return;
    pointerDownRef.current = false;
    if (tool === 'select') board.endDrag();
    else if (tool === 'eraser') board.endErase();
    else if (tool !== 'laser') board.end();
  };

  // Doble clic sobre un texto o una nota (con Seleccionar): editar su contenido
  const onDoubleClick = (event) => {
    if (tool !== 'select') return;
    const el = board.getElement(board.elementAt(pointOf(event)));
    if (!el || (el.t !== 'text' && el.t !== 'note')) return;
    setSelectedId(null);
    setEditor({ tool: el.t, x: el.p[0], y: el.p[1], text: el.tx || '', editId: el.id, color: el.c, width: el.w });
  };

  /* ------------------------------- Atajos ------------------------------- */

  useEffect(() => {
    if (!active) return undefined;
    const onKey = (event) => {
      const target = event.target;
      if (target instanceof HTMLElement && (target.isContentEditable || ['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName))) return;
      const key = event.key.toLowerCase();
      if ((event.ctrlKey || event.metaKey) && key === 'z') {
        event.preventDefault();
        if (event.shiftKey) boardRef.current.redo();
        else boardRef.current.undo();
        return;
      }
      if ((event.ctrlKey || event.metaKey) && key === 'y') {
        event.preventDefault();
        boardRef.current.redo();
        return;
      }
      if (event.ctrlKey || event.metaKey || event.altKey) return;
      // Supr / Retroceso borra lo seleccionado; Esc suelta la selección
      if (toolRef.current === 'select' && selectedIdRef.current) {
        if (event.key === 'Delete' || event.key === 'Backspace') {
          event.preventDefault();
          boardRef.current.removeElements([selectedIdRef.current]);
          setSelectedId(null);
          return;
        }
        if (event.key === 'Escape') {
          setSelectedId(null);
          return;
        }
      }
      if (TOOL_BY_KEY[key]) setTool(TOOL_BY_KEY[key]);
      if (key === '?') setShowKeys((v) => !v);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [active]);

  // Pegar imágenes con Ctrl+V (o Cmd+V): aparecen donde estaba el puntero
  useEffect(() => {
    if (!active) return undefined;
    const onPaste = (event) => {
      const target = event.target;
      if (target instanceof HTMLElement && (target.isContentEditable || ['INPUT', 'TEXTAREA'].includes(target.tagName))) return;
      const item = [...(event.clipboardData?.items || [])].find((i) => i.kind === 'file' && i.type.startsWith('image/'));
      if (!item) return;
      event.preventDefault();
      const file = item.getAsFile();
      boardRef.current
        .pasteImage({ file, ...lastPointRef.current })
        .catch((err) => toast.error(err.message || 'No se pudo pegar la imagen.'));
    };
    window.addEventListener('paste', onPaste);
    return () => window.removeEventListener('paste', onPaste);
  }, [active, toast]);

  const download = () => {
    const a = document.createElement('a');
    a.href = exportPng(board.getElements(), board.images);
    a.download = 'pizarra-tutoria.png';
    a.click();
  };

  const showStyle = !['select', 'eraser', 'laser'].includes(tool);
  const k = size.w / BOARD_W;
  const cursor =
    tool === 'select'
      ? hoverId || pointerDownRef.current
        ? 'move'
        : 'default'
      : tool === 'eraser'
        ? ERASER_CURSOR
        : tool === 'text'
          ? 'text'
          : tool === 'laser'
            ? 'none'
            : 'crosshair';
  const remote = board.remoteCursor;
  // Si el otro participante borra lo seleccionado, el recuadro desaparece solo
  const selectedEl = tool === 'select' && !editor ? board.getElement(selectedId) : null;
  const selectedBox = selectedEl ? boundsOf(selectedEl) : null;
  const editorColor = editor?.color ?? color;
  const editorWidth = editor?.width ?? width;

  const CARD = 'rounded-lg bg-white border border-border shadow-[0_1px_4px_rgba(28,27,46,0.10)]';

  return (
    <div className="relative h-full rounded-lg bg-[#F1F0F6] overflow-hidden">
      {/* Área de la hoja (deja espacio a las barras flotantes) */}
      <div ref={areaRef} className="absolute inset-0 pt-[112px] pb-[76px] px-3 md:pt-16 md:pb-4 md:pl-[76px] md:pr-4 flex items-center justify-center">
        <div
          className="relative rounded-lg bg-white border border-border shadow-[0_2px_10px_rgba(28,27,46,0.08)] overflow-hidden"
          style={{ width: size.w, height: size.h, ...BACKGROUNDS[background].style }}
        >
          <canvas
            ref={canvasRef}
            className="absolute inset-0 w-full h-full touch-none"
            style={{ cursor }}
            onPointerDown={onPointerDown}
            onPointerMove={onPointerMove}
            onPointerUp={onPointerUp}
            onPointerCancel={onPointerUp}
            onDoubleClick={onDoubleClick}
            onPointerLeave={board.hideCursor}
            aria-label="Lienzo de la pizarra compartida"
            role="img"
          />
          <canvas ref={laserCanvasRef} className="absolute inset-0 w-full h-full pointer-events-none" aria-hidden="true" />

          {selectedBox && (
            <div
              className="absolute pointer-events-none rounded-sm border-[1.5px] border-dashed border-primary"
              style={{
                left: selectedBox.x * k - 6,
                top: selectedBox.y * k - 6,
                width: selectedBox.w * k + 12,
                height: selectedBox.h * k + 12,
              }}
              aria-hidden="true"
            />
          )}

          {board.count === 0 && !editor && (
            <div className="absolute inset-0 flex flex-col items-center justify-center gap-1 text-center pointer-events-none select-none px-6">
              <p className="text-ink font-semibold">Pizarra compartida</p>
              <p className="text-sm text-ink-muted">Dibuja, escribe o pega una imagen con Ctrl+V. {peerName} lo verá al instante.</p>
            </div>
          )}

          {editor && (
            <textarea
              ref={editorRef}
              value={editor.text}
              onChange={(e) => setEditor((cur) => ({ ...cur, text: e.target.value.slice(0, 500) }))}
              onBlur={commitEditor}
              onKeyDown={(e) => {
                if (e.key === 'Escape') setEditor(null);
                if (e.key === 'Enter' && !e.shiftKey && editor.tool === 'text') {
                  e.preventDefault();
                  commitEditor();
                }
              }}
              aria-label={editor.tool === 'note' ? 'Texto de la nota' : 'Texto'}
              placeholder={editor.tool === 'note' ? 'Escribe la nota…' : 'Escribe…'}
              className="absolute resize-none outline-none font-semibold leading-[1.22] placeholder:text-ink-muted/60"
              style={
                editor.tool === 'note'
                  ? {
                      left: editor.x * size.w,
                      top: editor.y * size.h,
                      width: NOTE_W * k,
                      height: NOTE_H * k,
                      padding: 16 * k,
                      fontSize: fontSize({ t: 'note', w: editorWidth }) * k,
                      background: NOTE_FILL[editorColor],
                      color: '#2A2838',
                      borderRadius: 6 * k,
                      boxShadow: '0 4px 14px rgba(28,27,46,0.2)',
                    }
                  : {
                      left: editor.x * size.w,
                      top: editor.y * size.h,
                      minWidth: 160,
                      width: Math.max(160, (editor.text.split('\n').reduce((m, l) => Math.max(m, l.length), 0) + 2) * fontSize({ t: 'text', w: editorWidth }) * k * 0.56),
                      height: (editor.text.split('\n').length + 0.4) * fontSize({ t: 'text', w: editorWidth }) * k * 1.22,
                      fontSize: fontSize({ t: 'text', w: editorWidth }) * k,
                      color: editorColor,
                      background: 'transparent',
                      borderBottom: '1.5px dashed #9C98C4',
                    }
              }
            />
          )}

          {remote && (
            <div className="absolute pointer-events-none transition-[left,top] duration-75 ease-linear" style={{ left: remote.x * size.w, top: remote.y * size.h }} aria-hidden="true">
              <svg width="18" height="18" viewBox="0 0 18 18" className="drop-shadow">
                <path d="M2 1.5 L15 8.2 L9 9.6 L6.2 15.8 Z" fill="#E0A03A" stroke="#fff" strokeWidth="1.4" strokeLinejoin="round" />
              </svg>
              <span className="absolute left-3.5 top-4 whitespace-nowrap rounded-full bg-[#E0A03A] px-2 py-0.5 text-[11px] font-semibold text-[#1C1B2E]">{peerName}</span>
            </div>
          )}
        </div>
      </div>

      {/* Herramientas: vertical a la izquierda (escritorio) / horizontal abajo (celular) */}
      <div
        className={`${CARD} absolute z-10 flex gap-0.5 p-1 bottom-3 left-1/2 -translate-x-1/2 max-w-[calc(100%-24px)] overflow-x-auto md:overflow-visible md:flex-col md:bottom-auto md:top-1/2 md:left-3 md:translate-x-0 md:-translate-y-1/2`}
        role="toolbar"
        aria-label="Herramientas de la pizarra"
      >
        {TOOLS.map(({ id, label, key, Icon }, i) => (
          <React.Fragment key={id}>
            {(i === 1 || i === 3 || i === 7 || i === 9) && <span className="hidden md:block shrink-0 md:h-px md:w-6 md:mx-auto md:my-1 bg-border" aria-hidden="true" />}
            <button
              type="button"
              onClick={() => setTool(id)}
              aria-label={`${label} (${key})`}
              aria-pressed={tool === id}
              title={`${label} · ${key}`}
              className={`h-9 w-[33px] md:h-10 md:w-10 shrink-0 rounded-md flex items-center justify-center transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary ${
                tool === id ? 'bg-primary-soft text-primary' : 'text-ink-muted hover:bg-[#F1F0F8] hover:text-ink'
              }`}
            >
              <Icon className="w-[18px] h-[18px]" aria-hidden="true" />
            </button>
          </React.Fragment>
        ))}
      </div>

      {/* Estilo del trazo: arriba al centro (solo con herramientas de dibujo) */}
      {showStyle && (
        <div
          className={`${CARD} absolute z-10 flex items-center gap-0.5 p-1 top-[60px] left-3 right-3 overflow-x-auto md:overflow-visible md:right-auto md:top-3 md:left-1/2 md:-translate-x-1/2`}
          role="group"
          aria-label="Estilo del trazo"
        >
          {WB_COLORS.map((c, i) => (
            <button
              key={c}
              type="button"
              onClick={() => setColor(c)}
              aria-label={`Color ${COLOR_NAMES[i]}`}
              aria-pressed={color === c}
              title={COLOR_NAMES[i]}
              className="h-9 w-9 shrink-0 rounded-md flex items-center justify-center hover:bg-[#F6F5FB] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
            >
              <span
                className={`h-5 w-5 rounded-full transition-shadow ${color === c ? 'shadow-[0_0_0_2px_#fff,0_0_0_4px_var(--color-primary)]' : 'shadow-[inset_0_0_0_1px_rgba(0,0,0,0.12)]'}`}
                style={{ backgroundColor: tool === 'note' ? NOTE_FILL[c] : c }}
              />
            </button>
          ))}
          <span className="shrink-0 w-px h-6 bg-border mx-1" aria-hidden="true" />
          {[1, 2, 3].map((w) => (
            <button
              key={w}
              type="button"
              onClick={() => setWidth(w)}
              aria-label={`Grosor ${WIDTH_NAMES[w - 1]}`}
              aria-pressed={width === w}
              title={WIDTH_NAMES[w - 1]}
              className={`h-9 w-9 shrink-0 rounded-md flex items-center justify-center focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary ${width === w ? 'bg-primary-soft' : 'hover:bg-[#F6F5FB]'}`}
            >
              <span className={`rounded-full ${width === w ? 'bg-primary' : 'bg-ink-muted'}`} style={{ width: 3 + w * 4, height: 3 + w * 4 }} />
            </button>
          ))}
        </div>
      )}

      {/* Acciones: arriba a la derecha */}
      <div className={`${CARD} absolute z-10 top-3 right-3 flex items-center gap-0.5 p-1`}>
        <IconButton label="Deshacer (Ctrl+Z)" onClick={board.undo} disabled={!board.canUndo}><Undo2 className="w-[18px] h-[18px]" /></IconButton>
        <IconButton label="Rehacer (Ctrl+Shift+Z)" onClick={board.redo} disabled={!board.canRedo}><Redo2 className="w-[18px] h-[18px]" /></IconButton>
        <span className="w-px h-6 bg-border mx-1" aria-hidden="true" />
        <IconButton label={`Fondo: ${BACKGROUNDS[background].label}`} onClick={() => setBackground(BG_ORDER[(BG_ORDER.indexOf(background) + 1) % BG_ORDER.length])}>
          <Grid3x3 className="w-[18px] h-[18px]" />
        </IconButton>
        <IconButton label="Atajos de teclado (?)" onClick={() => setShowKeys((v) => !v)} active={showKeys} className="hidden md:flex"><Keyboard className="w-[18px] h-[18px]" /></IconButton>
        <IconButton label="Descargar como imagen" onClick={download}><Download className="w-[18px] h-[18px]" /></IconButton>
        <IconButton label="Limpiar pizarra" onClick={() => setConfirmClear(true)} disabled={!board.count} className="hover:!bg-[var(--color-danger-soft)] hover:!text-danger"><Trash2 className="w-[18px] h-[18px]" /></IconButton>
      </div>

      {showKeys && (
        <div className={`${CARD} absolute z-20 right-3 top-16 w-64 p-4 text-sm`} role="dialog" aria-label="Atajos de teclado">
          <p className="font-semibold text-ink mb-2">Atajos de teclado</p>
          <dl className="grid grid-cols-[1fr_auto] gap-y-1 text-[13px]">
            {TOOLS.map((t) => (
              <React.Fragment key={t.id}>
                <dt className="text-ink-muted">{t.label}</dt>
                <dd><kbd className="rounded border border-border bg-[#F7F7FA] px-1.5 text-[12px] text-ink">{t.key}</kbd></dd>
              </React.Fragment>
            ))}
            <dt className="text-ink-muted">Deshacer</dt><dd><kbd className="rounded border border-border bg-[#F7F7FA] px-1.5 text-[12px] text-ink">Ctrl Z</kbd></dd>
            <dt className="text-ink-muted">Rehacer</dt><dd><kbd className="rounded border border-border bg-[#F7F7FA] px-1.5 text-[12px] text-ink">Ctrl ⇧ Z</kbd></dd>
            <dt className="text-ink-muted">Pegar imagen</dt><dd><kbd className="rounded border border-border bg-[#F7F7FA] px-1.5 text-[12px] text-ink">Ctrl V</kbd></dd>
            <dt className="text-ink-muted">Editar texto o nota</dt><dd><kbd className="rounded border border-border bg-[#F7F7FA] px-1.5 text-[12px] text-ink">Doble clic</kbd></dd>
            <dt className="text-ink-muted">Borrar lo seleccionado</dt><dd><kbd className="rounded border border-border bg-[#F7F7FA] px-1.5 text-[12px] text-ink">Supr</kbd></dd>
            <dt className="text-ink-muted">Forma perfecta</dt><dd><kbd className="rounded border border-border bg-[#F7F7FA] px-1.5 text-[12px] text-ink">⇧ al arrastrar</kbd></dd>
          </dl>
        </div>
      )}

      <ConfirmDialog
        isOpen={confirmClear}
        onClose={() => setConfirmClear(false)}
        onConfirm={() => {
          board.clear();
          setConfirmClear(false);
        }}
        title="¿Limpiar la pizarra?"
        message={`Se borrará todo el contenido para ti y para ${peerName}. Podrás recuperarlo con Deshacer.`}
        confirmLabel="Limpiar pizarra"
        cancelLabel="Cancelar"
      />
    </div>
  );
}
