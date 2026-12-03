import React from 'react';
import { AlertTriangle, Captions, Circle, Clock, Loader2, MonitorUp, RefreshCw, WifiOff } from 'lucide-react';
import { VideoTile, ParticipantAvatar } from '../VideoTile';
import { Whiteboard } from '../Whiteboard';
import { ControlBar } from './ControlBar';
import { ChatPanel } from './ChatPanel';
import { InfoPanel } from './InfoPanel';
import { PeoplePanel } from './PeoplePanel';
import { ReactionsLayer } from './ReactionsLayer';
import { CaptionsNoticeDialog, RecordingRequestDialog } from './ConsentDialogs';
import { formatClock } from '../../lib/format';

const NOTICE_TONES = {
  info: 'bg-room-surface text-room-text',
  warning: 'bg-[#4A3B1C] text-[#FDE1A7]',
  danger: 'bg-[#5C2320] text-[#FFD7D3]',
};

/** Aviso flotante (estado, privacidad o consentimiento). Siempre visible mientras aplica. */
function Notice({ tone = 'info', icon: Icon, spin = false, children, action }) {
  return (
    <div className={`pointer-events-auto flex items-center gap-3 rounded-lg pl-3.5 pr-2 py-2 text-sm shadow-[0_4px_16px_rgba(0,0,0,0.35)] ${NOTICE_TONES[tone]}`} role="status">
      {Icon && <Icon className={`w-4 h-4 shrink-0 ${spin ? 'motion-safe:animate-spin' : ''}`} aria-hidden="true" />}
      <span className="flex-1 min-w-0 leading-snug">{children}</span>
      {action}
    </div>
  );
}

function NoticeAction({ onClick, children }) {
  return (
    <button type="button" onClick={onClick} className="shrink-0 rounded-full px-3 py-1.5 text-[13px] font-semibold bg-white/15 hover:bg-white/25 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white">
      {children}
    </button>
  );
}

/** Vista de la llamada (estilo Google Meet). Solo presentación: la lógica vive en useVideoRoom. */
export function CallView({ room }) {
  const { call, captions, recorder } = room;
  const connected = call.status === 'connected';
  const mediaFlowing = connected || call.status === 'reconnecting';
  const remoteVisible = mediaFlowing && !!call.remoteStream && (call.peerMedia.cam || call.peerMedia.screen);
  const waitingFor = room.role === 'tutor' ? 'tu estudiante' : 'tu tutor';

  const connectionNotice = {
    connecting: 'Conectando con el servidor…',
    negotiating: `Conectando con ${room.peerFirstName}…`,
    reconnecting: 'Se interrumpió la conexión. Reconectando…',
  }[call.status];

  const issueText =
    call.connectionIssue === 'server'
      ? 'No hay conexión con el servidor de la sala. Revisa tu conexión a internet.'
      : `No se pudo conectar con ${room.peerFirstName}. Es posible que la red (por ejemplo, el wifi de la universidad) bloquee las conexiones directas. ${
          room.relayAvailable ? 'Reintenta o prueba con otra red.' : 'Prueba con otra red o con datos móviles.'
        }`;

  const notices = [
    call.connectionIssue && (
      <Notice key="issue" tone="danger" icon={WifiOff} action={<NoticeAction onClick={call.retryConnection}>Reintentar</NoticeAction>}>
        {issueText}
      </Notice>
    ),
    !call.connectionIssue && connectionNotice && call.peer && (
      <Notice key="conn" icon={call.status === 'reconnecting' ? RefreshCw : Loader2} spin>{connectionNotice}</Notice>
    ),
    recorder.recording && (
      <Notice key="rec" tone="danger" icon={Circle}>
        Grabando con autorización de {room.peerFirstName} <span className="tabular-nums">{formatClock(recorder.elapsed)}</span>. Se guardará solo en este equipo.
      </Notice>
    ),
    room.peerRecording && (
      <Notice key="peer-rec" tone="danger" icon={Circle} action={<NoticeAction onClick={room.revokeRecordingConsent}>Retirar autorización</NoticeAction>}>
        {room.peerFirstName} está grabando la sesión con tu autorización.
      </Notice>
    ),
    call.screenSharing && (
      <Notice key="screen" tone="warning" icon={MonitorUp} action={<NoticeAction onClick={room.toggleScreenShare}>Dejar de presentar</NoticeAction>}>
        Estás presentando. Revisa que no haya información confidencial a la vista.
      </Notice>
    ),
    captions.peerEnabled && (
      <Notice key="captions" icon={Captions}>{room.peerFirstName} activó los subtítulos en su navegador.</Notice>
    ),
    connected && call.stats.quality === 'poor' && (
      <Notice key="net" tone="warning" icon={AlertTriangle}>Tu conexión es inestable. Bajamos la calidad del video.</Notice>
    ),
    room.remainingSeconds != null && room.remainingSeconds > 0 && room.remainingSeconds < 10 * 60 && (
      <Notice key="closing" tone="warning" icon={Clock}>
        La sala se cerrará en <span className="tabular-nums">{formatClock(room.remainingSeconds)}</span>.
      </Notice>
    ),
  ].filter(Boolean);

  const remoteTile = (compact) =>
    call.peer ? (
      <VideoTile
        stream={call.remoteStream}
        showVideo={remoteVisible}
        name={call.peer.name}
        photoUrl={call.peer.photoUrl}
        micOff={!call.peerMedia.mic}
        sharing={call.peerMedia.screen}
        handUp={call.peerHandUp}
        fit={call.peerMedia.screen ? 'contain' : 'cover'}
        compact={compact}
        className="w-full h-full rounded-lg"
      />
    ) : (
      <div className="w-full h-full rounded-lg bg-room-surface flex flex-col items-center justify-center gap-4 text-center px-6">
        {call.status === 'error' || call.status === 'replaced' ? (
          <>
            <AlertTriangle className="w-8 h-8 text-room-presence" aria-hidden="true" />
            <p className="text-room-text text-lg max-w-md">
              {call.status === 'replaced' ? 'Abriste esta sesión en otra pestaña o dispositivo. Continúa desde allí.' : call.error}
            </p>
          </>
        ) : compact ? (
          <p className="text-room-muted text-sm">Esperando a {waitingFor}</p>
        ) : (
          <>
            {room.counterpart && <ParticipantAvatar name={room.counterpart.name} photoUrl={room.counterpart.photoUrl} size="xl" />}
            <div>
              <p className="text-room-text text-xl">Esperando a {room.counterpart?.name || waitingFor}</p>
              <p className="text-room-muted text-sm mt-1">Te avisaremos cuando se una. Mientras tanto, puedes preparar la pizarra.</p>
            </div>
          </>
        )}
      </div>
    );

  const selfTile = (
    <VideoTile
      stream={room.localStream}
      muted
      mirrored
      showVideo={call.camOn && !!room.localStream?.getVideoTracks().length}
      name="Tú"
      photoUrl={room.user?.photoUrl}
      micOff={!call.micOn}
      sharing={call.screenSharing}
      handUp={call.handUp}
      compact
      className="w-full h-full rounded-lg"
    />
  );

  const panel = { chat: ChatPanel, info: InfoPanel, people: PeoplePanel }[room.panel];
  const PanelComponent = panel || null;

  return (
    <div className="h-[100dvh] bg-room-bg text-room-text flex flex-col overflow-hidden">
      <div className="relative flex-1 min-h-0 flex gap-4 px-3 sm:px-4 pt-3 sm:pt-4">
        <main className="relative flex-1 min-w-0" aria-label="Sesión en curso">
          {/* La pizarra se mantiene montada (oculta) para no perder lo que dibuje el otro participante */}
          <div className={room.boardOpen ? 'flex h-full gap-4' : 'hidden'}>
            <div className="flex-1 min-w-0">
              <Whiteboard send={call.send} subscribe={call.subscribe} active={room.boardOpen} peerName={room.peerFirstName} />
            </div>
            {room.boardOpen && (
              <div className="hidden xl:flex w-64 flex-col gap-3">
                <div className="aspect-video">{remoteTile(true)}</div>
                <div className="aspect-video">{selfTile}</div>
              </div>
            )}
          </div>

          {!room.boardOpen && (
            <>
              {remoteTile(false)}
              <div className="absolute right-3 bottom-3 w-36 sm:w-60 aspect-video rounded-lg shadow-[0_6px_20px_rgba(0,0,0,0.5)]">{selfTile}</div>
            </>
          )}

          {notices.length > 0 && (
            <div className="pointer-events-none absolute top-3 left-1/2 -translate-x-1/2 w-[min(94%,640px)] space-y-2 z-10">{notices}</div>
          )}

          <ReactionsLayer reactions={call.reactions} peerFirstName={room.peerFirstName} />

          {(captions.myLine || captions.peerLine) && (
            <div className="absolute left-1/2 -translate-x-1/2 bottom-6 w-[min(86%,760px)] space-y-1.5 pointer-events-none" aria-live="polite">
              {captions.peerLine && (
                <p className="text-white text-lg leading-snug bg-[rgba(32,33,36,0.85)] rounded-lg px-4 py-2">
                  <span className="font-semibold text-room-accent">{room.peerFirstName}: </span>
                  {captions.peerLine}
                </p>
              )}
              {captions.myLine && (
                <p className="text-white/90 leading-snug bg-[rgba(32,33,36,0.75)] rounded-lg px-4 py-1.5">
                  <span className="font-semibold text-room-presence">Tú: </span>
                  {captions.myLine}
                </p>
              )}
            </div>
          )}
        </main>

        {PanelComponent && <PanelComponent room={room} />}
      </div>

      <ControlBar room={room} />

      <CaptionsNoticeDialog room={room} />
      <RecordingRequestDialog room={room} />
    </div>
  );
}
