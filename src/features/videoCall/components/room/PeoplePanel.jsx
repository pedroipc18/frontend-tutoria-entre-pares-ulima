import React from 'react';
import { Hand, Mic, MicOff, MonitorUp } from 'lucide-react';
import { ParticipantAvatar } from '../VideoTile';
import { ROLE_LABEL } from '../../lib/format';
import { SidePanel } from './SidePanel';

function PersonRow({ name, photoUrl, role, isSelf, micOn, handUp, sharing }) {
  return (
    <li className="flex items-center gap-3 py-2.5">
      <ParticipantAvatar name={name} photoUrl={photoUrl} size="sm" />
      <div className="min-w-0 flex-1">
        <p className="text-sm font-semibold truncate">{name}{isSelf && <span className="font-normal text-ink-muted"> (tú)</span>}</p>
        <p className="text-xs text-ink-muted">{ROLE_LABEL[role] || ''}</p>
      </div>
      <div className="flex items-center gap-2 text-ink-muted">
        {handUp && <Hand className="w-4 h-4 text-warning" aria-label="Mano levantada" />}
        {sharing && <MonitorUp className="w-4 h-4" aria-label="Presentando" />}
        {micOn ? <Mic className="w-4 h-4" aria-label="Micrófono activado" /> : <MicOff className="w-4 h-4 text-danger" aria-label="Micrófono desactivado" />}
      </div>
    </li>
  );
}

/** Participantes de la tutoría (siempre dos: tutor y estudiante). */
export function PeoplePanel({ room }) {
  const { call } = room;
  const total = call.peer ? 2 : 1;
  return (
    <SidePanel title="Participantes" subtitle={`${total} de 2 en la sala`} onClose={room.closePanel}>
      <ul className="divide-y divide-border">
        <PersonRow name={room.selfName} photoUrl={room.user?.photoUrl} role={room.role} isSelf micOn={call.micOn} handUp={call.handUp} sharing={call.screenSharing} />
        {call.peer ? (
          <PersonRow name={call.peer.name} photoUrl={call.peer.photoUrl} role={call.peer.role} micOn={call.peerMedia.mic} handUp={call.peerHandUp} sharing={call.peerMedia.screen} />
        ) : (
          <li className="py-3 text-sm text-ink-muted">{room.peerName} todavía no se une.</li>
        )}
      </ul>
    </SidePanel>
  );
}
