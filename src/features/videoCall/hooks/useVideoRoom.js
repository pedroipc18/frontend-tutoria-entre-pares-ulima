import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useAuth } from '../../../context/AuthContext';
import { useToast } from '../../../context/ToastContext';
import { videoCallService } from '../services/videoCallService';
import { useVideoCall } from './useVideoCall';
import { transcriptToText, useLiveCaptions } from './useLiveCaptions';
import { useRecorder } from './useRecorder';

/**
 * useVideoRoom — Orquesta toda la sala: acceso, lobby, llamada, consentimientos y cierre.
 *
 * Es la ÚNICA fuente de lógica de la sala. Los componentes de /components/room solo reciben
 * el objeto que devuelve este hook y pintan la interfaz; así el diseño puede cambiarse por
 * completo sin tocar WebRTC, seguridad ni reglas de negocio.
 */

const RECORDING_REQUEST_TIMEOUT_MS = 30_000;

async function getMedia({ audioDeviceId, videoDeviceId } = {}) {
  const audio = {
    echoCancellation: true,
    noiseSuppression: true,
    autoGainControl: true,
    ...(audioDeviceId ? { deviceId: { exact: audioDeviceId } } : {}),
  };
  const video = {
    width: { ideal: 1280 },
    height: { ideal: 720 },
    frameRate: { ideal: 24, max: 30 },
    ...(videoDeviceId ? { deviceId: { exact: videoDeviceId } } : {}),
  };
  try {
    return { stream: await navigator.mediaDevices.getUserMedia({ audio, video }), warning: '' };
  } catch {
    try {
      return {
        stream: await navigator.mediaDevices.getUserMedia({ audio }),
        warning: 'No se pudo acceder a la cámara. Ingresarás solo con audio.',
      };
    } catch {
      return {
        stream: new MediaStream(),
        warning: 'Sin acceso a cámara ni micrófono. Podrás usar el chat y la pizarra.',
      };
    }
  }
}

export function useVideoRoom(sessionId) {
  const { user } = useAuth();
  const toast = useToast();
  const selfName = user ? `${user.firstName} ${user.lastName}` : 'Tú';

  // checking | blocked | lobby | call | ended
  const [phase, setPhase] = useState('checking');
  const [endReason, setEndReason] = useState('left'); // left | closed
  const [access, setAccess] = useState(null);
  const [accessError, setAccessError] = useState('');
  const [slowServer, setSlowServer] = useState(false);
  const [now, setNow] = useState(Date.now());

  const [localStream, setLocalStream] = useState(null);
  const [mediaWarning, setMediaWarning] = useState('');
  const [devices, setDevices] = useState({ audio: [], video: [] });
  const [selectedDevices, setSelectedDevices] = useState({ audio: '', video: '' });
  const [lobbyMic, setLobbyMic] = useState(true);
  const [lobbyCam, setLobbyCam] = useState(true);

  const [panel, setPanel] = useState(null); // null | 'info' | 'people' | 'chat' (uno a la vez, como Meet)
  const [boardOpen, setBoardOpen] = useState(false);
  const [boardActivity, setBoardActivity] = useState(false);
  const [lobbyParticipants, setLobbyParticipants] = useState([]);
  const [readCount, setReadCount] = useState(0);
  const [callStartedAt, setCallStartedAt] = useState(null);
  const [callEndedAt, setCallEndedAt] = useState(null);

  // Consentimientos
  const [captionsNoticeOpen, setCaptionsNoticeOpen] = useState(false);
  const [recordingRequest, setRecordingRequest] = useState('idle'); // idle | pending
  const [incomingRecordingRequest, setIncomingRecordingRequest] = useState(false);
  const [peerRecording, setPeerRecording] = useState(false);
  const requestTimerRef = useRef(null);

  /* ---------------------------- Acceso a la sala --------------------------- */

  const checkAccess = useCallback(async () => {
    setPhase('checking');
    setAccessError('');
    setSlowServer(false);
    const slowTimer = setTimeout(() => setSlowServer(true), 3500);
    try {
      const result = await videoCallService.getRoomAccess(sessionId);
      setAccess(result);
      setPhase(result.canJoin ? 'lobby' : 'blocked');
    } catch (err) {
      setAccessError(err.message || 'No se pudo verificar el acceso a la sala.');
      setPhase('blocked');
    } finally {
      clearTimeout(slowTimer);
    }
  }, [sessionId]);

  useEffect(() => {
    checkAccess();
  }, [checkAccess]);

  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(t);
  }, []);

  useEffect(() => {
    if (phase !== 'blocked' || access?.code !== 'ROOM_NOT_OPEN_YET') return undefined;
    const wait = new Date(access.opensAt).getTime() - Date.now();
    const t = setTimeout(checkAccess, Math.max(1000, wait + 1000));
    return () => clearTimeout(t);
  }, [phase, access, checkAccess]);

  /* --------------------------------- Lobby -------------------------------- */

  const acquireMedia = useCallback(async (choice = {}) => {
    const { stream, warning } = await getMedia(choice);
    setLocalStream((prev) => {
      prev?.getTracks().forEach((t) => t.stop());
      return stream;
    });
    setMediaWarning(warning);
    try {
      const list = await navigator.mediaDevices.enumerateDevices();
      setDevices({
        audio: list.filter((d) => d.kind === 'audioinput' && d.deviceId),
        video: list.filter((d) => d.kind === 'videoinput' && d.deviceId),
      });
      setSelectedDevices({
        audio: stream.getAudioTracks()[0]?.getSettings().deviceId || '',
        video: stream.getVideoTracks()[0]?.getSettings().deviceId || '',
      });
    } catch {
      /* sin lista de dispositivos */
    }
  }, []);

  useEffect(() => {
    if (phase === 'lobby' && !localStream) acquireMedia();
  }, [phase, localStream, acquireMedia]);

  // Lobby: quién ya está dentro de la sala (se consulta cada 5 s)
  useEffect(() => {
    if (phase !== 'lobby') return undefined;
    setLobbyParticipants(access?.participants || []);
    let cancelled = false;
    const poll = async () => {
      try {
        const { participants } = await videoCallService.getPresence(sessionId);
        if (!cancelled) setLobbyParticipants(participants || []);
      } catch {
        /* sin presencia: no bloquea el ingreso */
      }
    };
    const t = setInterval(poll, 5000);
    return () => {
      cancelled = true;
      clearInterval(t);
    };
  }, [phase, sessionId, access]);

  useEffect(() => {
    const a = localStream?.getAudioTracks()[0];
    const v = localStream?.getVideoTracks()[0];
    if (a) a.enabled = lobbyMic;
    if (v) v.enabled = lobbyCam;
  }, [localStream, lobbyMic, lobbyCam]);

  const selectDevice = useCallback(
    (kind, deviceId) => {
      const next = { ...selectedDevices, [kind]: deviceId };
      acquireMedia({ audioDeviceId: next.audio, videoDeviceId: next.video });
    },
    [selectedDevices, acquireMedia]
  );

  // Al salir de la página: cámara y micrófono apagados
  const streamRef = useRef(null);
  streamRef.current = localStream;
  useEffect(() => () => streamRef.current?.getTracks().forEach((t) => t.stop()), []);

  /* --------------------------------- Llamada ------------------------------- */

  const call = useVideoCall({
    sessionId,
    iceServers: access?.iceServers || [],
    iceTransportPolicy: access?.iceTransportPolicy || 'all',
    localStream,
    enabled: phase === 'call',
  });

  const peerName = call.peer?.name || access?.counterpart?.name || (access?.role === 'tutor' ? 'Estudiante' : 'Tutor');
  const peerFirstName = peerName.split(' ')[0];

  const captions = useLiveCaptions({
    send: call.send,
    subscribe: call.subscribe,
    selfName,
    peerName,
    micOn: call.micOn,
  });
  const recorder = useRecorder({ fileName: `tutoria-${access?.session?.code || sessionId}` });

  useEffect(() => {
    if (call.status === 'connected' && !callStartedAt) setCallStartedAt(Date.now());
  }, [call.status, callStartedAt]);

  const finishCall = useCallback(
    (reason) => {
      if (recorder.recording) recorder.stop();
      captions.stop();
      call.leave();
      streamRef.current?.getTracks().forEach((t) => t.stop());
      setCallEndedAt(Date.now());
      setEndReason(reason);
      setPanel(null);
      setIncomingRecordingRequest(false);
      setPhase('ended');
    },
    [recorder, captions, call]
  );

  // Cierre automático por horario (lo ordena el servidor)
  useEffect(() => {
    if (phase === 'call' && call.status === 'closed') finishCall('closed');
  }, [phase, call.status, finishCall]);

  // Entrada y salida del otro participante
  const prevPeerRef = useRef(null);
  useEffect(() => {
    const prev = prevPeerRef.current;
    if (call.peer && !prev) toast.info(`${call.peer.name} se unió a la sesión.`);
    if (!call.peer && prev) {
      toast.warning(`${prev.name} salió de la sesión.`);
      if (recorder.recording) recorder.stop();
      setPeerRecording(false);
      setIncomingRecordingRequest(false);
      setRecordingRequest('idle');
    }
    prevPeerRef.current = call.peer;
  }, [call.peer, toast, recorder]);

  /* ------------------------ Mensajes de control P2P ------------------------ */

  const recorderRef = useRef(recorder);
  recorderRef.current = recorder;
  const startRecordingRef = useRef(null);

  useEffect(
    () =>
      call.subscribe((msg) => {
        switch (msg.type) {
          case 'wb':
          case 'wb:clear':
            setBoardActivity(true);
            break;
          case 'board:open':
            setBoardOpen(true);
            break;
          case 'recording:request':
            setIncomingRecordingRequest(true);
            break;
          case 'recording:cancel':
            setIncomingRecordingRequest(false);
            break;
          case 'recording:response':
            clearTimeout(requestTimerRef.current);
            setRecordingRequest('idle');
            if (msg.accepted) startRecordingRef.current?.();
            else toast.warning(`${peerFirstName} no autorizó la grabación.`);
            break;
          case 'recording:state':
            setPeerRecording(msg.on);
            break;
          case 'recording:revoke':
            if (recorderRef.current.recording) {
              recorderRef.current.stop();
              call.send('recording:state', { on: false });
              toast.warning(`${peerFirstName} retiró su autorización. La grabación se detuvo y se guardó lo grabado hasta ahora.`);
            }
            break;
          default:
            break;
        }
      }),
    [call.subscribe, call.send, peerFirstName, toast]
  );

  /* ------------------------------- Grabación ------------------------------- */

  const startRecording = useCallback(() => {
    try {
      recorder.start({
        localStream,
        remoteStream: call.remoteStream,
        title: `${access?.session?.courseName || 'Tutoría'} · ${access?.session?.code || ''}`,
      });
      call.send('recording:state', { on: true });
      toast.info('Grabación iniciada. Se guardará solo en este equipo.');
    } catch (err) {
      toast.error(err.message);
    }
  }, [recorder, localStream, call, access, toast]);
  startRecordingRef.current = startRecording;

  const toggleRecording = useCallback(() => {
    if (recorder.recording) {
      recorder.stop();
      call.send('recording:state', { on: false });
      toast.success('Grabación guardada en este equipo.');
      return;
    }
    if (recordingRequest === 'pending') {
      clearTimeout(requestTimerRef.current);
      call.send('recording:cancel');
      setRecordingRequest('idle');
      return;
    }
    // La grabación requiere el consentimiento explícito del otro participante
    if (!call.send('recording:request')) {
      toast.warning('La grabación requiere que el otro participante esté conectado.');
      return;
    }
    setRecordingRequest('pending');
    clearTimeout(requestTimerRef.current);
    requestTimerRef.current = setTimeout(() => {
      setRecordingRequest('idle');
      call.send('recording:cancel');
      toast.warning(`${peerFirstName} no respondió la solicitud de grabación.`);
    }, RECORDING_REQUEST_TIMEOUT_MS);
  }, [recorder, recordingRequest, call, toast, peerFirstName]);

  const respondRecordingRequest = useCallback(
    (accepted) => {
      call.send('recording:response', { accepted });
      setIncomingRecordingRequest(false);
    },
    [call]
  );

  const revokeRecordingConsent = useCallback(() => {
    call.send('recording:revoke');
  }, [call]);

  useEffect(() => () => clearTimeout(requestTimerRef.current), []);

  /* --------------------------- Subtítulos (opt-in) -------------------------- */

  const toggleCaptions = useCallback(() => {
    if (captions.enabled) captions.stop();
    else setCaptionsNoticeOpen(true);
  }, [captions]);

  const confirmCaptions = useCallback(() => {
    setCaptionsNoticeOpen(false);
    captions.start();
  }, [captions]);

  /* ------------------------------ Otros controles --------------------------- */

  const toggleScreenShare = useCallback(async () => {
    try {
      if (call.screenSharing) await call.stopScreenShare();
      else await call.startScreenShare();
    } catch (err) {
      if (err?.name !== 'NotAllowedError') toast.error(err.message || 'No se pudo compartir la pantalla.');
    }
  }, [call, toast]);

  const toggleBoard = useCallback(() => {
    if (!boardOpen) call.send('board:open');
    setBoardOpen(!boardOpen);
    setBoardActivity(false);
  }, [boardOpen, call]);

  const togglePanel = useCallback((name) => setPanel((current) => (current === name ? null : name)), []);
  const closePanel = useCallback(() => setPanel(null), []);
  const toggleChat = useCallback(() => togglePanel('chat'), [togglePanel]);
  const chatOpen = panel === 'chat';

  const peerMessages = call.messages.filter((m) => m.from === 'peer').length;
  const unreadMessages = chatOpen ? 0 : Math.max(0, peerMessages - readCount);
  useEffect(() => {
    if (chatOpen) setReadCount(peerMessages);
  }, [chatOpen, peerMessages]);

  const enterCall = useCallback(() => {
    setCallStartedAt(null);
    setCallEndedAt(null);
    setPhase('call');
  }, []);

  const rejoin = useCallback(() => {
    setLocalStream(null);
    captions.clearTranscript();
    setPhase('lobby');
  }, [captions]);

  const leaveCall = useCallback(() => finishCall('left'), [finishCall]);

  /* ------------------------------ Transcripción ---------------------------- */

  const transcriptText = useMemo(
    () =>
      transcriptToText(
        captions.transcript,
        access?.session
          ? `Transcripción · ${access.session.courseName} — «${access.session.topic}» · ${access.session.date}\n`
          : ''
      ),
    [captions.transcript, access]
  );

  const downloadTranscript = useCallback(() => {
    const blob = new Blob([transcriptText], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `transcripcion-${access?.session?.code || sessionId}.txt`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 5000);
  }, [transcriptText, access, sessionId]);

  const copyTranscript = useCallback(async () => {
    try {
      await navigator.clipboard.writeText(transcriptText);
      toast.success('Transcripción copiada al portapapeles.');
    } catch {
      toast.error('No se pudo copiar la transcripción.');
    }
  }, [transcriptText, toast]);

  /* ------------------------------ Datos derivados --------------------------- */

  const remainingSeconds = access?.closesAt ? (new Date(access.closesAt).getTime() - now) / 1000 : null;
  const elapsedSeconds = callStartedAt ? ((callEndedAt || now) - callStartedAt) / 1000 : 0;
  const opensInSeconds = access?.opensAt ? (new Date(access.opensAt).getTime() - now) / 1000 : 0;
  const privacyMode = access?.iceTransportPolicy === 'relay';
  const relayAvailable = !!access?.relay;

  return {
    // Contexto
    sessionId,
    user,
    selfName,
    peerName,
    peerFirstName,
    role: access?.role,
    session: access?.session,
    counterpart: access?.counterpart,
    access,
    accessError,
    slowServer,
    phase,
    endReason,
    privacyMode,
    relayAvailable,
    remainingSeconds,
    elapsedSeconds,
    opensInSeconds,
    checkAccess,

    // Lobby
    localStream,
    mediaWarning,
    devices,
    selectedDevices,
    selectDevice,
    lobbyMic,
    lobbyCam,
    toggleLobbyMic: () => setLobbyMic((v) => !v),
    toggleLobbyCam: () => setLobbyCam((v) => !v),
    enterCall,

    // Llamada
    call,
    captions,
    recorder,
    panel,
    togglePanel,
    closePanel,
    chatOpen,
    toggleChat,
    lobbyParticipants,
    unreadMessages,
    boardOpen,
    boardActivity,
    toggleBoard,
    toggleScreenShare,
    leaveCall,
    rejoin,

    // Consentimientos
    captionsNoticeOpen,
    setCaptionsNoticeOpen,
    toggleCaptions,
    confirmCaptions,
    recordingRequest,
    incomingRecordingRequest,
    respondRecordingRequest,
    peerRecording,
    revokeRecordingConsent,
    toggleRecording,

    // Cierre
    transcriptText,
    downloadTranscript,
    copyTranscript,
  };
}
