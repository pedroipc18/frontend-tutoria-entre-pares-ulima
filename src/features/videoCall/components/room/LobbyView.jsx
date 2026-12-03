import React, { useEffect, useRef, useState } from 'react';
import { CalendarDays, Lock, Mic, MicOff, Video, VideoOff } from 'lucide-react';
import { formatLongDate } from '../../../../utils/dateUtils';
import { RoomShell } from './RoomShell';
import { ParticipantAvatar } from '../VideoTile';

const SELECT_CLASS =
  'w-full h-10 appearance-none rounded-full border border-border bg-white pl-9 pr-4 text-sm text-ink truncate focus:outline-none focus:ring-2 focus:ring-primary/25 focus:border-primary hover:border-[#C7C3E4]';

function useMicLevel(stream, enabled) {
  const [level, setLevel] = useState(0);
  useEffect(() => {
    const track = stream?.getAudioTracks()[0];
    if (!track || !enabled) {
      setLevel(0);
      return undefined;
    }
    const ctx = new AudioContext();
    const analyser = ctx.createAnalyser();
    analyser.fftSize = 512;
    ctx.createMediaStreamSource(new MediaStream([track])).connect(analyser);
    const data = new Uint8Array(analyser.frequencyBinCount);
    let raf;
    const loop = () => {
      analyser.getByteTimeDomainData(data);
      let peak = 0;
      for (let i = 0; i < data.length; i += 1) peak = Math.max(peak, Math.abs(data[i] - 128));
      setLevel(Math.min(1, peak / 56));
      raf = requestAnimationFrame(loop);
    };
    loop();
    return () => {
      cancelAnimationFrame(raf);
      ctx.close().catch(() => {});
    };
  }, [stream, enabled]);
  return level;
}

/** Botón redondo sobre la vista previa (estilo Meet): borde blanco encendido, rojo apagado. */
function PreviewToggle({ on, disabled, onClick, label, IconOn, IconOff, level = 0 }) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      aria-label={label}
      aria-pressed={!on}
      title={label}
      className={`relative h-14 w-14 rounded-full flex items-center justify-center transition-colors disabled:opacity-40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-black ${
        on ? 'border border-white/80 text-white hover:bg-white/15' : 'bg-room-danger text-white hover:brightness-110'
      }`}
    >
      {on ? <IconOn className="w-6 h-6" aria-hidden="true" /> : <IconOff className="w-6 h-6" aria-hidden="true" />}
      {on && level > 0.04 && (
        <span className="absolute -bottom-1 left-1/2 -translate-x-1/2 flex gap-[3px]" aria-hidden="true">
          {[0.3, 0.6, 0.3].map((f, i) => (
            <span key={i} className="w-1 rounded-full bg-[#7FE0A8]" style={{ height: 3 + level * 10 * (1 - Math.abs(i - 1) * 0.4) }} />
          ))}
        </span>
      )}
    </button>
  );
}

function DeviceSelect({ icon: Icon, label, value, devices, onChange }) {
  return (
    <label className="relative block min-w-0">
      <span className="sr-only">{label}</span>
      <Icon className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-ink-muted pointer-events-none" aria-hidden="true" />
      <select className={SELECT_CLASS} value={value} onChange={(e) => onChange(e.target.value)} aria-label={label}>
        {devices.map((d) => (
          <option key={d.deviceId} value={d.deviceId}>{d.label || label}</option>
        ))}
      </select>
    </label>
  );
}

/** Pantalla previa a la llamada, al estilo de Meet e integrada en la web. */
export function LobbyView({ room }) {
  const { session, localStream, devices, selectedDevices, counterpart, lobbyParticipants } = room;
  const hasAudio = !!localStream?.getAudioTracks().length;
  const hasVideo = !!localStream?.getVideoTracks().length;
  const camOn = room.lobbyCam && hasVideo;
  const micOn = room.lobbyMic && hasAudio;
  const level = useMicLevel(localStream, micOn);
  const videoRef = useRef(null);
  const inside = lobbyParticipants?.[0];

  useEffect(() => {
    const el = videoRef.current;
    if (!el) return;
    if (el.srcObject !== localStream) el.srcObject = localStream || null;
    if (localStream) el.play().catch(() => {});
  }, [localStream]);

  return (
    <RoomShell sessionId={room.sessionId} sessionCode={session?.code}>
      <div className="grid lg:grid-cols-[minmax(0,1.55fr)_minmax(300px,1fr)] gap-8 lg:gap-14 items-center lg:min-h-[calc(100vh-220px)]">
        {/* Vista previa */}
        <section aria-label="Vista previa de tu cámara">
          <div className="relative aspect-video rounded-lg overflow-hidden bg-room-bg">
            <video ref={videoRef} autoPlay playsInline muted className={`w-full h-full object-cover -scale-x-100 ${camOn ? '' : 'invisible'}`} />
            {!camOn && (
              <div className="absolute inset-0 flex flex-col items-center justify-center gap-3">
                <ParticipantAvatar name={room.selfName} photoUrl={room.user?.photoUrl} size="lg" />
                <p className="text-room-text text-sm">{hasVideo ? 'La cámara está desactivada' : 'No hay cámara disponible'}</p>
              </div>
            )}
            <p className="absolute left-4 top-3 text-sm font-semibold text-white [text-shadow:0_1px_3px_rgba(0,0,0,0.6)]">{room.selfName}</p>
            <div className="absolute inset-x-0 bottom-0 flex items-center justify-center gap-4 pb-5 pt-12 bg-gradient-to-t from-black/45 to-transparent">
              <PreviewToggle on={micOn} disabled={!hasAudio} onClick={room.toggleLobbyMic} label={micOn ? 'Desactivar micrófono' : 'Activar micrófono'} IconOn={Mic} IconOff={MicOff} level={level} />
              <PreviewToggle on={camOn} disabled={!hasVideo} onClick={room.toggleLobbyCam} label={camOn ? 'Desactivar cámara' : 'Activar cámara'} IconOn={Video} IconOff={VideoOff} />
            </div>
          </div>

          {(devices.audio.length > 0 || devices.video.length > 0) && (
            <div className="mt-3 grid sm:grid-cols-2 gap-2">
              {devices.audio.length > 0 && (
                <DeviceSelect icon={Mic} label="Micrófono" value={selectedDevices.audio} devices={devices.audio} onChange={(id) => room.selectDevice('audio', id)} />
              )}
              {devices.video.length > 0 && (
                <DeviceSelect icon={Video} label="Cámara" value={selectedDevices.video} devices={devices.video} onChange={(id) => room.selectDevice('video', id)} />
              )}
            </div>
          )}

          {room.mediaWarning && (
            <p className="mt-3 text-sm text-warning bg-[var(--color-warning-soft)] rounded-card px-3 py-2" role="status">
              {room.mediaWarning}
            </p>
          )}
        </section>

        {/* Unirse */}
        <section className="text-center lg:text-left">
          <h1 className="screen-title">¿Todo listo para unirte?</h1>

          <div className="mt-4 flex items-center justify-center lg:justify-start gap-3 min-h-[40px]" aria-live="polite">
            {inside ? (
              <>
                <ParticipantAvatar name={inside.name} photoUrl={inside.photoUrl} size="sm" />
                <p className="text-ink"><span className="font-semibold">{inside.name}</span> ya está en la sala</p>
              </>
            ) : (
              <p className="text-ink-muted">
                {counterpart ? `${counterpart.name} todavía no ha entrado` : 'Nadie más está aquí todavía'}
              </p>
            )}
          </div>

          <button
            type="button"
            onClick={room.enterCall}
            disabled={!localStream}
            className="mt-6 h-12 px-9 rounded-full bg-primary text-white text-base font-semibold shadow-[0_1px_2px_rgba(28,27,46,0.12)] hover:bg-primary-dark disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2"
          >
            Unirse ahora
          </button>

          <dl className="mt-8 mx-auto lg:mx-0 max-w-sm text-left ulima-card p-4 space-y-2.5 text-sm">
            <div>
              <dt className="sr-only">Curso</dt>
              <dd className="font-semibold text-ink">{session?.courseName}</dd>
              <dd className="text-ink-muted">{session?.topic}</dd>
            </div>
            <div className="flex items-center gap-2 text-ink-muted">
              <CalendarDays className="w-4 h-4 text-primary shrink-0" aria-hidden="true" />
              <dt className="sr-only">Horario</dt>
              <dd>{session?.date ? formatLongDate(session.date) : ''}, de {session?.startHour} a {session?.endHour}</dd>
            </div>
            <div className="flex items-start gap-2 text-ink-muted pt-2.5 border-t border-border">
              <Lock className="w-4 h-4 text-success shrink-0 mt-0.5" aria-hidden="true" />
              <dd>Cifrado de extremo a extremo. Nadie puede grabar sin tu autorización.</dd>
            </div>
          </dl>
        </section>
      </div>
    </RoomShell>
  );
}
