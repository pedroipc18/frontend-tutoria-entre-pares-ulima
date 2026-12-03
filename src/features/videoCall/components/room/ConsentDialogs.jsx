import React from 'react';
import { Modal, Button } from '../../../../components/ui';

/** Aviso de privacidad antes de activar los subtítulos (opt-in explícito). */
export function CaptionsNoticeDialog({ room }) {
  return (
    <Modal
      isOpen={room.captionsNoticeOpen}
      onClose={() => room.setCaptionsNoticeOpen(false)}
      title="Activar subtítulos y transcripción"
      size="sm"
      footer={
        <>
          <Button variant="secondary" onClick={() => room.setCaptionsNoticeOpen(false)}>Cancelar</Button>
          <Button onClick={room.confirmCaptions}>Activar</Button>
        </>
      }
    >
      <div className="space-y-3 text-sm text-ink-muted leading-relaxed">
        <p>
          Los subtítulos usan el reconocimiento de voz integrado en tu navegador. Para transcribir, el navegador
          puede enviar el audio de <strong className="text-ink">tu micrófono</strong> a los servidores de su proveedor
          (Google en Chrome, Microsoft en Edge). La plataforma no recibe ni guarda ese audio.
        </p>
        <p>
          {room.peerFirstName} verá un aviso mientras los subtítulos estén activos. La transcripción solo existe en
          esta pantalla hasta que la descargues o salgas.
        </p>
        <p>No actives esta función si en la sesión se tratarán datos personales o información confidencial.</p>
      </div>
    </Modal>
  );
}

/** Solicitud entrante para grabar: el otro participante debe autorizar explícitamente. */
export function RecordingRequestDialog({ room }) {
  return (
    <Modal
      isOpen={room.incomingRecordingRequest}
      onClose={() => room.respondRecordingRequest(false)}
      title="Solicitud de grabación"
      size="sm"
      footer={
        <>
          <Button variant="secondary" onClick={() => room.respondRecordingRequest(false)}>Rechazar</Button>
          <Button onClick={() => room.respondRecordingRequest(true)}>Autorizar</Button>
        </>
      }
    >
      <div className="space-y-3 text-sm text-ink-muted leading-relaxed">
        <p>
          <strong className="text-ink">{room.peerName}</strong> solicita grabar esta sesión. La grabación incluirá tu
          audio y tu video, y se guardará únicamente en su equipo; no se sube a ningún servidor.
        </p>
        <p>Podrás retirar tu autorización en cualquier momento y la grabación se detendrá.</p>
      </div>
    </Modal>
  );
}
