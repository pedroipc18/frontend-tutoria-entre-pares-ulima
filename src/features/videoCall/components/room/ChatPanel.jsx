import React, { useEffect, useRef, useState } from 'react';
import { Lock, SendHorizontal } from 'lucide-react';
import { splitLinks, MAX_CHAT_LENGTH } from '../../lib/dataProtocol';
import { SidePanel } from './SidePanel';

const timeOf = (at) => new Date(at).toLocaleTimeString('es-PE', { hour: '2-digit', minute: '2-digit' });

/** Chat de la sesión (P2P cifrado; los mensajes no se guardan en ningún servidor). */
export function ChatPanel({ room }) {
  const { call } = room;
  const [draft, setDraft] = useState('');
  const endRef = useRef(null);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
  }, [call.messages.length]);

  const submit = (event) => {
    event.preventDefault();
    if (call.sendChat(draft)) setDraft('');
  };

  // Agrupa mensajes consecutivos del mismo autor, como en Meet
  const groups = [];
  call.messages.forEach((m) => {
    const last = groups[groups.length - 1];
    if (last && last.from === m.from && m.at - last.items[last.items.length - 1].at < 120_000) last.items.push(m);
    else groups.push({ from: m.from, items: [m] });
  });

  return (
    <SidePanel
      title="Mensajes de la sesión"
      onClose={room.closePanel}
      footer={
        <form onSubmit={submit} className="px-4 pb-4">
          <div className="flex items-center gap-1 rounded-full bg-[#F1F0F8] pl-4 pr-1 focus-within:ring-2 focus-within:ring-primary/30">
            <input
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              placeholder={call.dataChannelOpen ? 'Enviar un mensaje' : 'Disponible al conectar'}
              disabled={!call.dataChannelOpen}
              maxLength={MAX_CHAT_LENGTH}
              aria-label="Mensaje"
              className="flex-1 min-w-0 h-11 bg-transparent text-sm text-ink placeholder:text-ink-muted focus:outline-none disabled:cursor-not-allowed"
            />
            <button
              type="submit"
              disabled={!call.dataChannelOpen || !draft.trim()}
              aria-label="Enviar mensaje"
              className="h-9 w-9 rounded-full flex items-center justify-center text-primary hover:bg-primary-soft disabled:text-ink-muted/50 disabled:hover:bg-transparent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
            >
              <SendHorizontal className="w-5 h-5" />
            </button>
          </div>
        </form>
      }
    >
      <p className="text-xs text-ink-muted bg-[#F7F7FA] rounded-lg px-3 py-2.5 flex gap-2">
        <Lock className="w-3.5 h-3.5 shrink-0 mt-px text-success" aria-hidden="true" />
        Los mensajes viajan cifrados directo a {room.peerFirstName} y se borran al salir de la sesión.
      </p>

      <div className="mt-4 space-y-4" aria-live="polite">
        {groups.map((g) => (
          <div key={g.items[0].id}>
            <p className="text-[13px]">
              <span className="font-semibold">{g.from === 'me' ? 'Tú' : room.peerName}</span>
              <span className="text-ink-muted ml-2">{timeOf(g.items[0].at)}</span>
            </p>
            {g.items.map((m) => (
              <p key={m.id} className="text-sm leading-snug mt-0.5 break-words">
                {splitLinks(m.text).map((part, i) =>
                  part.href ? (
                    <a key={i} href={part.href} target="_blank" rel="noopener noreferrer" className="text-primary underline break-all">
                      {part.text}
                    </a>
                  ) : (
                    <React.Fragment key={i}>{part.text}</React.Fragment>
                  )
                )}
              </p>
            ))}
          </div>
        ))}
        <div ref={endRef} />
      </div>
    </SidePanel>
  );
}
