import React from 'react';

/** Reacciones que flotan desde la esquina inferior izquierda del escenario (estilo Meet). */
export function ReactionsLayer({ reactions, peerFirstName }) {
  return (
    <div className="pointer-events-none absolute left-3 bottom-14 top-0 w-60 overflow-hidden" aria-live="polite">
      {reactions.map((r) => {
        return (
          <div key={r.id} className="room-reaction absolute bottom-0 flex flex-col items-center gap-1" style={{ left: r.lane * 56 }}>
            <span className="text-[34px] leading-none drop-shadow-[0_2px_6px_rgba(0,0,0,0.35)]" aria-hidden="true">{r.emoji}</span>
            <span className="rounded-full bg-[rgba(14,12,34,0.78)] px-2 py-0.5 text-[11px] font-semibold text-white whitespace-nowrap">
              {r.from === 'me' ? 'Tú' : peerFirstName}
            </span>
            <span className="sr-only">{`${r.from === 'me' ? 'Tú' : peerFirstName} reaccionó con ${r.emoji}`}</span>
          </div>
        );
      })}
    </div>
  );
}
