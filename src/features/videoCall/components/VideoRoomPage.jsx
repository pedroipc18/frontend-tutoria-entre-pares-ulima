import React from 'react';
import { useParams } from 'react-router-dom';
import { useVideoRoom } from '../hooks/useVideoRoom';
import { BlockedScreen, CheckingScreen } from './room/RoomStatusScreens';
import { LobbyView } from './room/LobbyView';
import { CallView } from './room/CallView';
import { EndedView } from './room/EndedView';

/**
 * Sala virtual de tutoría — videollamada propia construida sobre WebRTC.
 *
 * Arquitectura de la carpeta videoCall/:
 *   hooks/useVideoRoom.js   → toda la lógica de la sala (acceso, consentimientos, cierre)
 *   hooks/useVideoCall.js   → motor WebRTC (señalización, P2P, estadísticas)
 *   lib/                    → protocolo validado, código de seguridad, utilidades
 *   components/room/*       → SOLO presentación: reciben `room` y pintan la interfaz
 *
 * Para rediseñar la interfaz basta con editar components/room/* y VideoTile/Whiteboard,
 * sin tocar hooks/ ni lib/.
 */
export function VideoRoomPage() {
  const { sessionId } = useParams();
  const room = useVideoRoom(sessionId);

  switch (room.phase) {
    case 'checking':
      return <CheckingScreen room={room} />;
    case 'blocked':
      return <BlockedScreen room={room} />;
    case 'lobby':
      return <LobbyView room={room} />;
    case 'ended':
      return <EndedView room={room} />;
    default:
      return <CallView room={room} />;
  }
}
