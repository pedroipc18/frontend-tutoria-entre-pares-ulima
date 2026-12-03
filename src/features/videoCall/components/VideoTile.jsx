import React, { useEffect, useRef, useState } from 'react';
import { Hand, MicOff, MonitorUp } from 'lucide-react';
import { useSpeaking } from '../hooks/useSpeaking';

const AVATAR_SIZES = {
  sm: 'w-9 h-9 text-sm',
  md: 'w-16 h-16 text-xl',
  lg: 'w-24 h-24 text-3xl',
  xl: 'w-32 h-32 text-4xl',
};

function initialsOf(name) {
  return String(name || '?')
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0].toUpperCase())
    .join('');
}

/** Avatar circular de la sala: foto o iniciales sobre el primario de la marca. */
export function ParticipantAvatar({ name, photoUrl, size = 'md', ring = false }) {
  const [failed, setFailed] = useState(false);
  const base = `${AVATAR_SIZES[size] || AVATAR_SIZES.md} rounded-full shrink-0 transition-shadow ${ring ? 'shadow-[0_0_0_4px_var(--room-accent)]' : ''}`;
  if (photoUrl && !failed) {
    return <img src={photoUrl} alt="" onError={() => setFailed(true)} className={`${base} object-cover`} />;
  }
  return (
    <span className={`${base} bg-primary text-white font-semibold flex items-center justify-center select-none`} aria-hidden="true">
      {initialsOf(name)}
    </span>
  );
}

/** Indicador de audio (tres barras) que se mueve cuando la persona habla. */
function SpeakingBars() {
  return (
    <span className="flex items-center gap-[2px] h-3.5" aria-hidden="true">
      {[0, 1, 2].map((i) => (
        <span key={i} className="w-[3px] rounded-full bg-room-accent motion-safe:animate-[room-eq_0.9s_ease-in-out_infinite]" style={{ height: '100%', animationDelay: `${i * 0.15}s` }} />
      ))}
    </span>
  );
}

/**
 * Mosaico de un participante (estilo Meet): video o avatar, nombre abajo a la izquierda,
 * estado del micrófono arriba a la derecha, mano levantada y borde cuando habla.
 */
export function VideoTile({
  stream,
  muted = false,
  mirrored = false,
  showVideo = true,
  name = '',
  photoUrl = '',
  micOff = false,
  sharing = false,
  handUp = false,
  fit = 'cover',
  compact = false,
  className = '',
}) {
  const videoRef = useRef(null);
  const speaking = useSpeaking(stream, !micOff);
  const videoVisible = showVideo && !!stream;

  useEffect(() => {
    const el = videoRef.current;
    if (!el) return;
    if (el.srcObject !== stream) el.srcObject = stream || null;
    if (stream) el.play().catch(() => {});
  }, [stream]);

  return (
    <div className={`relative overflow-hidden bg-room-surface ${className}`}>
      <video
        ref={videoRef}
        autoPlay
        playsInline
        muted={muted}
        className={`w-full h-full ${fit === 'contain' ? 'object-contain bg-black' : 'object-cover'} ${mirrored ? '-scale-x-100' : ''} ${videoVisible ? '' : 'invisible'}`}
      />

      {!videoVisible && (
        <div className="absolute inset-0 flex items-center justify-center">
          <ParticipantAvatar name={name} photoUrl={photoUrl} size={compact ? 'md' : 'xl'} ring={speaking} />
        </div>
      )}

      {/* Borde de quien habla */}
      <span className={`pointer-events-none absolute inset-0 rounded-[inherit] transition-shadow duration-200 ${speaking && videoVisible ? 'shadow-[inset_0_0_0_3px_var(--room-accent)]' : ''}`} aria-hidden="true" />

      {handUp && (
        <span className="absolute left-2.5 top-2.5 flex items-center gap-1.5 rounded-full bg-room-presence px-2 py-1 text-xs font-semibold text-[#1C1B2E]">
          <Hand className="w-3.5 h-3.5" aria-hidden="true" />
          {!compact && 'Mano levantada'}
          <span className="sr-only">{compact ? 'Mano levantada' : ''}</span>
        </span>
      )}

      <span className="absolute right-2.5 top-2.5 h-7 w-7 rounded-full bg-[rgba(32,33,36,0.65)] flex items-center justify-center">
        {micOff ? <MicOff className="w-4 h-4 text-white" aria-label="Micrófono desactivado" /> : speaking ? <SpeakingBars /> : <span className="h-1.5 w-1.5 rounded-full bg-white/60" aria-hidden="true" />}
      </span>

      <span className={`absolute left-3 bottom-2.5 right-12 flex items-center gap-1.5 text-white font-semibold truncate [text-shadow:0_1px_3px_rgba(0,0,0,0.7)] ${compact ? 'text-xs' : 'text-sm'}`}>
        {sharing && <MonitorUp className="w-4 h-4 shrink-0" aria-label="Presentando" />}
        <span className="truncate">{name}</span>
      </span>
    </div>
  );
}
