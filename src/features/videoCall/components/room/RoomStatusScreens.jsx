import React from 'react';
import { Link } from 'react-router-dom';
import { AlertCircle, Clock, Loader2 } from 'lucide-react';
import { Button } from '../../../../components/ui';
import { formatClock } from '../../lib/format';
import { RoomShell } from './RoomShell';

/** Mientras se verifica el acceso (y se enciende el servidor gratuito si estaba en reposo). */
export function CheckingScreen({ room }) {
  return (
    <RoomShell sessionId={room.sessionId}>
      <div className="flex flex-col items-center justify-center text-center py-24">
        <Loader2 className="w-8 h-8 animate-spin text-primary" aria-hidden="true" />
        <p className="subtitle-text mt-4">Preparando la sala virtual…</p>
        {room.slowServer && (
          <p className="text-sm text-ink-muted mt-1 max-w-sm" role="status">
            El servidor se está iniciando. La primera conexión del día puede tardar hasta un minuto.
          </p>
        )}
      </div>
    </RoomShell>
  );
}

/** Cuando la sala no está disponible para el usuario. */
export function BlockedScreen({ room }) {
  const notOpenYet = room.access?.code === 'ROOM_NOT_OPEN_YET';
  const session = room.session;
  return (
    <RoomShell sessionId={room.sessionId} sessionCode={session?.code}>
      <div className="max-w-xl mx-auto py-10">
        <div className="ulima-card p-8 text-center">
          <div className={`w-12 h-12 rounded-full flex items-center justify-center mx-auto mb-4 ${notOpenYet ? 'bg-primary-soft text-primary' : 'bg-[var(--color-danger-soft)] text-danger'}`}>
            {notOpenYet ? <Clock className="w-6 h-6" aria-hidden="true" /> : <AlertCircle className="w-6 h-6" aria-hidden="true" />}
          </div>
          <h1 className="section-title">
            {notOpenYet ? 'La sala todavía no está abierta' : 'No puedes ingresar a esta sala'}
          </h1>
          <p className="text-ink-muted mt-2">{room.accessError || room.access?.reason}</p>
          {session && (
            <p className="text-sm text-ink-muted mt-1">
              {session.courseName}, de {session.startHour} a {session.endHour}
            </p>
          )}
          {notOpenYet && room.opensInSeconds > 0 && (
            <div className="mt-6" aria-live="polite">
              <p className="text-sm text-ink-muted">Se abre en</p>
              <p className="text-4xl font-bold text-primary tabular-nums tracking-tight">{formatClock(room.opensInSeconds)}</p>
              <p className="text-xs text-ink-muted mt-1">Esta página se actualizará sola.</p>
            </div>
          )}
          <div className="mt-7 flex flex-wrap justify-center gap-3">
            <Link to={`/sesiones/${room.sessionId}`}>
              <Button variant="secondary">Volver al detalle de la sesión</Button>
            </Link>
            {room.accessError && <Button onClick={room.checkAccess}>Reintentar</Button>}
          </div>
        </div>
      </div>
    </RoomShell>
  );
}
