import React, { useState } from 'react';
import { CalendarDays, ChevronDown, EyeOff, Globe, Lock, ShieldCheck } from 'lucide-react';
import { formatLongDate } from '../../../../utils/dateUtils';
import { SidePanel } from './SidePanel';

const QUALITY_TEXT = { good: 'Estable', fair: 'Regular', poor: 'Inestable', unknown: 'Midiendo…' };

/** Detalles de la sesión y su seguridad (equivale al panel "Información" de Meet). */
export function InfoPanel({ room }) {
  const [showTechnical, setShowTechnical] = useState(false);
  const { call, session, privacyMode } = room;
  const { stats } = call;
  const relayed = privacyMode || stats.path === 'relay';

  return (
    <SidePanel title="Detalles de la sesión" onClose={room.closePanel}>
      <section className="space-y-1">
        <p className="font-semibold">{session?.courseName}</p>
        <p className="text-sm text-ink-muted">{session?.topic}</p>
        <p className="text-sm text-ink-muted flex items-center gap-1.5 pt-1">
          <CalendarDays className="w-4 h-4 text-primary" aria-hidden="true" />
          {session?.date ? formatLongDate(session.date) : ''}, de {session?.startHour} a {session?.endHour}
        </p>
        <p className="text-sm text-ink-muted">Sesión {session?.code}</p>
      </section>

      <section className="mt-6">
        <h3 className="text-sm font-semibold flex items-center gap-2">
          <Lock className="w-4 h-4 text-success" aria-hidden="true" /> Cifrado de extremo a extremo
        </h3>
        {call.securityCode ? (
          <>
            <p className="mt-3 text-[22px] font-semibold tracking-[0.12em] tabular-nums text-center py-3 rounded-lg bg-[#F7F7FA] border border-border whitespace-nowrap">
              {call.securityCode.join(' ')}
            </p>
            <p className="text-sm text-ink-muted mt-2 leading-relaxed">
              Compara este código con el de {room.peerFirstName}. Si es el mismo, nadie puede interceptar la llamada,
              ni siquiera el servidor de la plataforma.
            </p>
          </>
        ) : (
          <p className="text-sm text-ink-muted mt-2">El código aparecerá cuando estén conectados.</p>
        )}
      </section>

      <section className="mt-6 space-y-3 text-sm text-ink-muted">
        <p className="flex gap-2.5">
          <ShieldCheck className="w-4 h-4 text-success shrink-0 mt-0.5" aria-hidden="true" />
          El chat, la pizarra y la transcripción no se guardan en ningún servidor.
        </p>
        <p className="flex gap-2.5">
          {relayed ? <EyeOff className="w-4 h-4 text-success shrink-0 mt-0.5" aria-hidden="true" /> : <Globe className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />}
          {relayed
            ? 'La conexión pasa por un servidor de retransmisión: tu dirección IP no es visible para el otro participante.'
            : 'Conexión directa entre ustedes: es la más rápida, pero cada navegador conoce la dirección IP del otro.'}
        </p>
      </section>

      <section className="mt-6 border-t border-border pt-3">
        <button
          type="button"
          onClick={() => setShowTechnical((v) => !v)}
          aria-expanded={showTechnical}
          className="w-full flex items-center justify-between py-1.5 text-sm font-semibold text-ink-muted hover:text-ink"
        >
          Detalles técnicos de la conexión
          <ChevronDown className={`w-4 h-4 transition-transform ${showTechnical ? 'rotate-180' : ''}`} aria-hidden="true" />
        </button>
        {showTechnical && (
          <dl className="grid grid-cols-2 gap-y-1.5 mt-2 text-[13px]">
            <dt className="text-ink-muted">Calidad</dt><dd>{QUALITY_TEXT[stats.quality]}</dd>
            <dt className="text-ink-muted">Ruta</dt><dd>{stats.path ? (stats.path === 'relay' ? 'Retransmitida (TURN)' : 'Directa (P2P)') : '—'}</dd>
            <dt className="text-ink-muted">Latencia</dt><dd>{stats.rttMs != null ? `${stats.rttMs} ms` : '—'}</dd>
            <dt className="text-ink-muted">Pérdida</dt><dd>{stats.lossPct}%</dd>
            <dt className="text-ink-muted">Recepción</dt><dd>{stats.kbpsIn} kbps{stats.fps ? `, ${stats.fps} fps` : ''}</dd>
            <dt className="text-ink-muted">Envío</dt><dd>{stats.kbpsOut} kbps</dd>
            {stats.adapted && (<><dt className="text-ink-muted">Ajuste</dt><dd className="text-warning">Video reducido por red lenta</dd></>)}
          </dl>
        )}
      </section>
    </SidePanel>
  );
}
