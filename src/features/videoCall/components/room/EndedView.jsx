import React from 'react';
import { Link } from 'react-router-dom';
import { Copy, Download, ShieldCheck } from 'lucide-react';
import { Button } from '../../../../components/ui';
import { formatClock } from '../../lib/format';
import { RoomShell } from './RoomShell';

const PILL_PRIMARY =
  'inline-flex items-center justify-center h-11 px-7 rounded-full bg-primary text-white font-semibold hover:bg-primary-dark focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2';
const PILL_SECONDARY =
  'inline-flex items-center justify-center h-11 px-7 rounded-full border border-primary/45 bg-white text-primary font-semibold hover:bg-primary-soft/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2';

/** Pantalla al salir (estilo Meet): qué pasó, y a dónde ir ahora según el rol. */
export function EndedView({ room }) {
  const isTutor = room.role === 'tutor';
  const closed = room.endReason === 'closed';
  const { transcript } = room.captions;

  return (
    <RoomShell sessionId={room.sessionId} sessionCode={room.session?.code}>
      <div className="max-w-xl mx-auto text-center py-10">
        <h1 className="screen-title">{closed ? 'La sala se cerró por horario' : 'Saliste de la sesión'}</h1>
        <p className="text-ink-muted mt-2">
          {room.elapsedSeconds > 0 ? (
            <>
              Estuviste conectado <span className="tabular-nums text-ink font-semibold">{formatClock(room.elapsedSeconds)}</span>. Tu asistencia quedó
              registrada en el historial de la sesión.
            </>
          ) : (
            'Tu asistencia quedó registrada en el historial de la sesión.'
          )}
        </p>

        <div className="mt-7 flex flex-wrap justify-center gap-3">
          {!closed && (
            <button type="button" onClick={room.rejoin} className={PILL_SECONDARY}>
              Volver a unirte
            </button>
          )}
          {isTutor ? (
            <Link to={`/sesiones/${room.sessionId}/cerrar`} className={PILL_PRIMARY}>Registrar cierre de la sesión</Link>
          ) : (
            <Link to={`/sesiones/${room.sessionId}`} className={PILL_PRIMARY}>Ir al detalle de la sesión</Link>
          )}
        </div>
        {!isTutor && <p className="text-sm text-ink-muted mt-3">Podrás calificar la tutoría cuando el tutor registre el cierre.</p>}

        {transcript.length > 0 && (
          <div className="ulima-card p-5 mt-10 text-left">
            <h2 className="subtitle-text">Transcripción de la sesión</h2>
            <p className="text-sm text-ink-muted mt-0.5">
              {transcript.length} intervenciones. Solo está disponible en esta pantalla; descárgala si la necesitas.
            </p>
            <div className="flex flex-wrap gap-2 mt-4">
              <Button size="sm" variant="secondary" leftIcon={<Download className="w-4 h-4" />} onClick={room.downloadTranscript}>Descargar</Button>
              <Button size="sm" variant="tertiary" leftIcon={<Copy className="w-4 h-4" />} onClick={room.copyTranscript}>Copiar</Button>
            </div>
            {isTutor && <p className="text-xs text-ink-muted mt-3">Puedes usarla como base para «Lo trabajado» al registrar el cierre.</p>}
          </div>
        )}

        <p className="text-xs text-ink-muted mt-8 inline-flex items-center gap-1.5">
          <ShieldCheck className="w-4 h-4 text-success" aria-hidden="true" />
          El chat, la pizarra y la transcripción no se guardan en ningún servidor.
        </p>
      </div>
    </RoomShell>
  );
}
