import React, { useEffect, useRef, useState } from 'react';
import {
  Captions,
  Circle,
  Hand,
  Info,
  Lock,
  MessageSquare,
  Mic,
  MicOff,
  MonitorUp,
  MoreVertical,
  PenTool,
  PhoneOff,
  SmilePlus,
  Square,
  Users,
  Video,
  VideoOff,
} from 'lucide-react';
import { REACTIONS } from '../../lib/dataProtocol';

/** Descripción emergente al pasar el mouse o al enfocar con teclado (como en Meet). */
function Tip({ text, children, className = 'inline-flex' }) {
  return (
    <span className={`relative group/tip ${className}`}>
      {children}
      <span
        role="tooltip"
        className="pointer-events-none absolute bottom-[calc(100%+10px)] left-1/2 -translate-x-1/2 whitespace-nowrap rounded-md bg-[#E8EAED] px-2.5 py-1 text-xs font-semibold text-[#202124] opacity-0 transition-opacity delay-300 group-hover/tip:opacity-100 group-focus-within/tip:opacity-100 z-40"
      >
        {text}
      </span>
    </span>
  );
}

/** Botón redondo central. off = desactivado (rojo), active = encendido (lavanda de marca). */
function RoundButton({ icon: Icon, label, onClick, active = false, off = false, disabled = false, pending = false, buttonRef, className = '' }) {
  const tone = off
    ? 'bg-room-danger text-white hover:brightness-110'
    : active
      ? 'bg-room-accent text-room-accent-ink hover:brightness-105'
      : 'bg-room-raised text-room-text hover:bg-room-hover';
  return (
    <Tip text={label} className={className || 'inline-flex'}>
      <button
        ref={buttonRef}
        type="button"
        onClick={onClick}
        disabled={disabled}
        aria-label={label}
        aria-pressed={active || off}
        className={`h-11 w-11 sm:h-12 sm:w-12 rounded-full flex items-center justify-center transition-[background-color,filter] disabled:opacity-40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white ${tone} ${pending ? 'motion-safe:animate-pulse' : ''}`}
      >
        <Icon className="w-5 h-5" aria-hidden="true" />
      </button>
    </Tip>
  );
}

/** Botón de la derecha (paneles): sin fondo, como en Meet; con punto o contador. */
function PanelButton({ icon: Icon, label, onClick, active = false, badge = 0, dot = false, className = '' }) {
  return (
    <Tip text={label} className={className || 'inline-flex'}>
      <button
        type="button"
        onClick={onClick}
        aria-label={badge ? `${label} (${badge} sin leer)` : label}
        aria-pressed={active}
        className={`relative h-12 w-12 rounded-full flex items-center justify-center transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white ${
          active ? 'text-room-accent hover:bg-room-raised' : 'text-room-text hover:bg-room-raised'
        }`}
      >
        <Icon className="w-[22px] h-[22px]" aria-hidden="true" />
        {active && <span className="absolute bottom-1.5 h-1 w-1 rounded-full bg-room-accent" aria-hidden="true" />}
        {badge > 0 && (
          <span className="absolute top-1.5 right-1.5 min-w-[18px] h-[18px] px-1 rounded-full bg-room-accent text-[10px] font-bold text-room-accent-ink flex items-center justify-center" aria-hidden="true">
            {badge > 9 ? '9+' : badge}
          </span>
        )}
        {dot && !badge && <span className="absolute top-2.5 right-2.5 h-2 w-2 rounded-full bg-room-presence" aria-hidden="true" />}
      </button>
    </Tip>
  );
}

function useDismiss(open, onClose, refs) {
  useEffect(() => {
    if (!open) return undefined;
    const onDown = (e) => {
      if (!refs.some((r) => r.current?.contains(e.target))) onClose();
    };
    const onKey = (e) => e.key === 'Escape' && onClose();
    document.addEventListener('pointerdown', onDown);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('pointerdown', onDown);
      document.removeEventListener('keydown', onKey);
    };
  }, [open, onClose]); // eslint-disable-line react-hooks/exhaustive-deps
}

/**
 * Barra inferior en tres zonas, como Google Meet:
 * izquierda hora y sesión · centro medios y colaboración · derecha paneles.
 * "Salir" queda separado del micrófono y la cámara para evitar colgar por accidente.
 */
export function ControlBar({ room }) {
  const { call, captions, recorder, session } = room;
  const [pickerOpen, setPickerOpen] = useState(false);
  const [moreOpen, setMoreOpen] = useState(false);
  const reactRef = useRef(null);
  const pickerRef = useRef(null);
  const moreRef = useRef(null);
  const menuRef = useRef(null);
  useDismiss(pickerOpen, () => setPickerOpen(false), [reactRef, pickerRef]);
  useDismiss(moreOpen, () => setMoreOpen(false), [moreRef, menuRef]);

  const [clock, setClock] = useState(() => new Date());
  useEffect(() => {
    const t = setInterval(() => setClock(new Date()), 15_000);
    return () => clearInterval(t);
  }, []);

  const recordLabel = recorder.recording ? 'Detener grabación' : room.recordingRequest === 'pending' ? 'Cancelar solicitud de grabación' : 'Solicitar grabación';

  // Menú ⋮: en escritorio solo grabar; en celular agrupa también lo secundario
  const menuItems = [
    { icon: Hand, label: call.handUp ? 'Bajar la mano' : 'Levantar la mano', onClick: call.toggleHand, active: call.handUp, mobileOnly: true },
    { icon: MonitorUp, label: call.screenSharing ? 'Dejar de presentar' : 'Presentar pantalla', onClick: room.toggleScreenShare, active: call.screenSharing, mobileOnly: true },
    captions.supported && { icon: Captions, label: captions.enabled ? 'Desactivar subtítulos' : 'Activar subtítulos', onClick: room.toggleCaptions, active: captions.enabled, mobileOnly: true },
    { icon: PenTool, label: room.boardOpen ? 'Cerrar la pizarra' : 'Abrir la pizarra', onClick: room.toggleBoard, active: room.boardOpen, mobileOnly: true },
    { icon: Users, label: 'Participantes', onClick: () => room.togglePanel('people'), active: room.panel === 'people', mobileOnly: true },
    { icon: Info, label: 'Detalles y seguridad', onClick: () => room.togglePanel('info'), active: room.panel === 'info', mobileOnly: true },
    recorder.supported && {
      icon: recorder.recording ? Square : Circle,
      label: recordLabel,
      onClick: room.toggleRecording,
      active: recorder.recording,
      disabled: !call.peer && !recorder.recording,
    },
  ].filter(Boolean);

  return (
    <footer className="relative flex items-center justify-between gap-3 px-3 sm:px-5 h-20 shrink-0">
      {/* Izquierda: hora y sesión */}
      <div className="hidden lg:flex items-center gap-3 min-w-0 flex-1 text-room-text">
        <span className="tabular-nums font-semibold">{clock.toLocaleTimeString('es-PE', { hour: '2-digit', minute: '2-digit' })}</span>
        <span className="h-4 w-px bg-room-line" aria-hidden="true" />
        <span className="truncate">{session?.courseName}</span>
        <Tip text="Cifrado de extremo a extremo">
          <button type="button" onClick={() => room.togglePanel('info')} aria-label="Ver la seguridad de la sesión" className="h-8 w-8 rounded-full flex items-center justify-center text-[#81C995] hover:bg-room-raised focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white">
            <Lock className="w-4 h-4" aria-hidden="true" />
          </button>
        </Tip>
      </div>

      {/* Centro: medios y colaboración */}
      <div className="flex items-center justify-center gap-2 sm:gap-3 flex-1 lg:flex-none">
        <RoundButton icon={call.micOn ? Mic : MicOff} off={!call.micOn} onClick={call.toggleMic} label={call.micOn ? 'Desactivar micrófono' : 'Activar micrófono'} />
        <RoundButton icon={call.camOn ? Video : VideoOff} off={!call.camOn} onClick={call.toggleCam} label={call.camOn ? 'Desactivar cámara' : 'Activar cámara'} />
        {captions.supported && (
          <RoundButton icon={Captions} active={captions.enabled} onClick={room.toggleCaptions} label={captions.enabled ? 'Desactivar subtítulos' : 'Activar subtítulos'} className="hidden md:inline-flex" />
        )}
        <div className="relative">
          <RoundButton buttonRef={reactRef} icon={SmilePlus} active={pickerOpen} onClick={() => setPickerOpen((v) => !v)} label="Enviar una reacción" disabled={!call.dataChannelOpen} />
          {pickerOpen && (
            <div ref={pickerRef} role="menu" aria-label="Reacciones" className="absolute bottom-[calc(100%+12px)] left-1/2 -translate-x-1/2 flex gap-0.5 rounded-full bg-room-surface p-1.5 shadow-[0_6px_24px_rgba(0,0,0,0.45)] z-30">
              {REACTIONS.map((emoji) => (
                <button
                  key={emoji}
                  type="button"
                  role="menuitem"
                  onClick={() => call.sendReaction(emoji)}
                  aria-label={`Reaccionar con ${emoji}`}
                  className="h-11 w-11 rounded-full text-2xl leading-none flex items-center justify-center transition-transform motion-safe:hover:scale-125 hover:bg-room-raised focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
                >
                  {emoji}
                </button>
              ))}
            </div>
          )}
        </div>
        <RoundButton icon={MonitorUp} active={call.screenSharing} onClick={room.toggleScreenShare} label={call.screenSharing ? 'Dejar de presentar' : 'Presentar pantalla'} className="hidden md:inline-flex" />
        <RoundButton icon={Hand} active={call.handUp} onClick={call.toggleHand} label={call.handUp ? 'Bajar la mano' : 'Levantar la mano'} className="hidden md:inline-flex" />
        <div className="relative">
          <RoundButton
            buttonRef={moreRef}
            icon={MoreVertical}
            active={moreOpen}
            pending={room.recordingRequest === 'pending'}
            onClick={() => setMoreOpen((v) => !v)}
            label="Más opciones"
          />
          {moreOpen && (
            <div ref={menuRef} role="menu" aria-label="Más opciones" className="absolute bottom-[calc(100%+12px)] left-1/2 -translate-x-1/2 sm:left-auto sm:right-0 sm:translate-x-0 w-64 rounded-lg bg-white py-2 shadow-[0_6px_24px_rgba(0,0,0,0.45)] z-30">
              {menuItems.map(({ icon: Icon, label, onClick, active, disabled, mobileOnly }) => (
                <button
                  key={label}
                  type="button"
                  role="menuitem"
                  disabled={disabled}
                  onClick={() => {
                    onClick();
                    setMoreOpen(false);
                  }}
                  className={`${mobileOnly ? 'flex md:hidden' : 'flex'} w-full items-center gap-4 px-4 py-3 text-left text-[15px] text-ink hover:bg-[#F1F0F8] disabled:opacity-40 focus-visible:outline-none focus-visible:bg-[#F1F0F8]`}
                >
                  <Icon className={`w-5 h-5 ${active ? 'text-primary' : 'text-ink-muted'}`} aria-hidden="true" />
                  <span className="flex-1">{label}</span>
                  {active && <span className="h-2 w-2 rounded-full bg-primary" aria-label="Activo" />}
                </button>
              ))}
            </div>
          )}
        </div>
        <Tip text="Salir de la sesión">
          <button
            type="button"
            onClick={room.leaveCall}
            aria-label="Salir de la sesión"
            className="h-11 sm:h-12 w-16 sm:w-[72px] rounded-full bg-room-danger text-white flex items-center justify-center hover:brightness-110 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
          >
            <PhoneOff className="w-5 h-5" aria-hidden="true" />
          </button>
        </Tip>
      </div>

      {/* Derecha: paneles */}
      <div className="flex items-center justify-end gap-0.5 lg:flex-1">
        <PanelButton icon={Info} label="Detalles y seguridad" onClick={() => room.togglePanel('info')} active={room.panel === 'info'} className="hidden md:inline-flex" />
        <PanelButton icon={Users} label="Participantes" onClick={() => room.togglePanel('people')} active={room.panel === 'people'} className="hidden md:inline-flex" />
        <PanelButton icon={MessageSquare} label="Chat" onClick={room.toggleChat} active={room.chatOpen} badge={room.unreadMessages} />
        <PanelButton icon={PenTool} label={room.boardOpen ? 'Cerrar la pizarra' : 'Pizarra'} onClick={room.toggleBoard} active={room.boardOpen} dot={room.boardActivity && !room.boardOpen} className="hidden md:inline-flex" />
      </div>
    </footer>
  );
}
