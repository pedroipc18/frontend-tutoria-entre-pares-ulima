import { useCallback, useEffect, useRef, useState } from 'react';
import { io } from 'socket.io-client';
import { getAuthToken } from '../../../services/apiClient';
import { SIGNALING_URL } from '../services/videoCallService';
import { computeSecurityCode } from '../lib/securityCode';
import { parsePeerMessage, REACTIONS } from '../lib/dataProtocol';

/**
 * useVideoCall — Motor de la videollamada (WebRTC puro, sin SDK de terceros).
 *
 * - Señalización: Socket.IO autenticado con el JWT de la app.
 * - Negociación: quien entra después a la sala hace la oferta y quien ya estaba responde
 *   (agrega su cámara y micrófono en la respuesta). Así se evitan ofertas cruzadas en el
 *   arranque; las renegociaciones posteriores (pantalla, ICE restart) usan "perfect negotiation".
 * - Los mensajes de señalización se procesan en orden estricto y, si llegan antes de que
 *   exista la conexión, se guardan en cola en vez de perderse.
 * - Medios: P2P cifrado (DTLS-SRTP); TURN de Cloudflare como respaldo si la red bloquea UDP.
 * - Canal de datos negociado (id 0): chat, pizarra y subtítulos viajan cifrados directamente
 *   entre navegadores; el servidor nunca los ve. Cada mensaje recibido se valida (dataProtocol).
 * - Modo privacidad opcional (iceTransportPolicy 'relay'): oculta la IP de cada participante.
 * - Calidad adaptativa: si la red empeora, baja la resolución/bitrate del video enviado.
 */

const QUALITY = { GOOD: 'good', FAIR: 'fair', POOR: 'poor', UNKNOWN: 'unknown' };
const CONNECT_TIMEOUT_MS = 20_000; // sin conexión tras este tiempo se avisa al usuario
const LOW_BANDWIDTH = { maxBitrate: 250_000, scaleResolutionDownBy: 2 };

export function useVideoCall({ sessionId, iceServers, iceTransportPolicy = 'all', localStream, enabled }) {
  const [status, setStatus] = useState('idle'); // idle|connecting|waiting|negotiating|connected|reconnecting|ended|closed|replaced|error
  const [error, setError] = useState('');
  const [signalingOnline, setSignalingOnline] = useState(false);
  const [self, setSelf] = useState(null);
  const [peer, setPeer] = useState(null);
  const [remoteStream, setRemoteStream] = useState(null);
  const [peerMedia, setPeerMedia] = useState({ mic: true, cam: true, screen: false });
  const [micOn, setMicOn] = useState(true);
  const [camOn, setCamOn] = useState(true);
  const [screenSharing, setScreenSharing] = useState(false);
  const [messages, setMessages] = useState([]);
  const [handUp, setHandUp] = useState(false);
  const [peerHandUp, setPeerHandUp] = useState(false);
  const [reactions, setReactions] = useState([]);
  const [securityCode, setSecurityCode] = useState(null);
  const [stats, setStats] = useState({ quality: QUALITY.UNKNOWN, path: null, rttMs: null, kbpsIn: 0, kbpsOut: 0, lossPct: 0, fps: null, adapted: false });
  const [dataChannelOpen, setDataChannelOpen] = useState(false);
  const [connectionIssue, setConnectionIssue] = useState(null); // null | 'server' | 'media'
  const [retryCount, setRetryCount] = useState(0);

  const socketRef = useRef(null);
  const pcRef = useRef(null);
  const dcRef = useRef(null);
  const selfRef = useRef(null);
  const politeRef = useRef(false);
  const makingOfferRef = useRef(false);
  const ignoreOfferRef = useRef(false);
  const videoSenderRef = useRef(null);
  const initiatorRef = useRef(false);
  const pendingLocalTracksRef = useRef(false);
  const pendingSignalsRef = useRef([]);
  const enqueueSignalRef = useRef(null);
  const remoteStreamRef = useRef(null);
  const screenTrackRef = useRef(null);
  const listenersRef = useRef(new Set());
  const mediaStateRef = useRef({ mic: true, cam: true, screen: false });
  const handUpRef = useRef(false);
  const lastReactionRef = useRef(0);
  const laneRef = useRef(0);
  const leavingRef = useRef(false);
  const statsPrevRef = useRef(null);
  const qualityStreakRef = useRef({ poor: 0, good: 0, adapted: false });
  const localStreamRef = useRef(localStream);
  localStreamRef.current = localStream;

  // El estado inicial de micrófono/cámara es el que el usuario eligió en el lobby
  useEffect(() => {
    const mic = localStream?.getAudioTracks()[0]?.enabled ?? false;
    const cam = localStream?.getVideoTracks()[0]?.enabled ?? false;
    setMicOn(mic);
    setCamOn(cam);
    mediaStateRef.current = { ...mediaStateRef.current, mic, cam };
  }, [localStream]);

  /* ---------------------------- Canal de datos ---------------------------- */

  const send = useCallback((type, payload = {}) => {
    const dc = dcRef.current;
    if (!dc || dc.readyState !== 'open') return false;
    try {
      dc.send(JSON.stringify({ type, ...payload }));
      return true;
    } catch {
      return false;
    }
  }, []);

  const subscribe = useCallback((listener) => {
    listenersRef.current.add(listener);
    return () => listenersRef.current.delete(listener);
  }, []);

  const broadcastMediaState = useCallback(() => {
    send('media', mediaStateRef.current);
    send('hand', { up: handUpRef.current });
  }, [send]);

  const pushReaction = useCallback((emoji, from) => {
    const id = `${Date.now()}-${Math.random().toString(16).slice(2)}`;
    // Carriles por turnos (4 columnas) y máximo 12 visibles: no se enciman ni inundan la pantalla
    const lane = laneRef.current;
    laneRef.current = (lane + 1) % 4;
    setReactions((prev) => [...prev.slice(-11), { id, emoji, from, lane }]);
    setTimeout(() => setReactions((prev) => prev.filter((r) => r.id !== id)), 4000);
  }, []);

  const handleData = useCallback((msg) => {
    if (!msg?.type) return;
    switch (msg.type) {
      case 'media':
        setPeerMedia({ mic: msg.mic, cam: msg.cam, screen: msg.screen });
        break;
      case 'hand':
        setPeerHandUp(msg.up);
        break;
      case 'reaction':
        pushReaction(msg.emoji, 'peer');
        break;
      case 'chat':
        setMessages((prev) => [...prev, { id: msg.id, from: 'peer', text: msg.text, at: msg.at }]);
        break;
      default:
        break;
    }
    listenersRef.current.forEach((fn) => fn(msg));
  }, [pushReaction]);

  /* ------------------------------ Conexión P2P ----------------------------- */

  const closePeer = useCallback(() => {
    const pc = pcRef.current;
    pcRef.current = null;
    dcRef.current = null;
    videoSenderRef.current = null;
    remoteStreamRef.current = null;
    pendingLocalTracksRef.current = false;
    statsPrevRef.current = null;
    qualityStreakRef.current = { poor: 0, good: 0, adapted: false };
    setDataChannelOpen(false);
    setSecurityCode(null);
    setPeerHandUp(false);
    if (pc) {
      pc.ontrack = null;
      pc.onicecandidate = null;
      pc.onnegotiationneeded = null;
      pc.onconnectionstatechange = null;
      try {
        pc.close();
      } catch {
        /* ya cerrada */
      }
    }
  }, []);

  /**
   * Agrega micrófono y cámara (o la pantalla compartida) a la conexión. Quien responde
   * reutiliza los canales que trae la oferta, para no tener que volver a negociar.
   */
  const attachLocalTracks = useCallback((pc) => {
    const stream = localStreamRef.current || new MediaStream();
    const used = new Set();
    const attach = (kind, track) => {
      const transceiver = pc
        .getTransceivers()
        .find((t) => !used.has(t) && !t.stopped && t.receiver.track?.kind === kind && !t.sender.track);
      if (transceiver) {
        used.add(transceiver);
        transceiver.sender.replaceTrack(track);
        transceiver.direction = 'sendrecv';
        try {
          transceiver.sender.setStreams?.(stream);
        } catch {
          /* navegador sin setStreams */
        }
        return transceiver.sender;
      }
      return pc.addTrack(track, stream);
    };
    stream.getAudioTracks().forEach((track) => attach('audio', track));
    const videoTrack = screenTrackRef.current || stream.getVideoTracks()[0];
    if (videoTrack) videoSenderRef.current = attach('video', videoTrack);
  }, []);

  const createPeer = useCallback(
    (remotePeer, { initiator }) => {
      const queued = pendingSignalsRef.current;
      pendingSignalsRef.current = [];
      closePeer();
      const socket = socketRef.current;
      const pc = new RTCPeerConnection({ iceServers, iceTransportPolicy, iceCandidatePoolSize: 2 });
      pcRef.current = pc;
      // Rol determinista para resolver choques de ofertas en renegociaciones
      politeRef.current = String(selfRef.current?.userId) > String(remotePeer.userId);
      makingOfferRef.current = false;
      ignoreOfferRef.current = false;
      initiatorRef.current = initiator;
      pendingLocalTracksRef.current = !initiator;
      remoteStreamRef.current = new MediaStream();
      setStatus('negotiating');

      // Quien inicia agrega sus pistas ya; quien responde lo hace al recibir la oferta
      if (initiator) attachLocalTracks(pc);

      const dc = pc.createDataChannel('tutoria', { negotiated: true, id: 0, ordered: true });
      dcRef.current = dc;
      dc.onopen = () => {
        setDataChannelOpen(true);
        broadcastMediaState();
        listenersRef.current.forEach((fn) => fn({ type: '__open' }));
      };
      dc.onclose = () => setDataChannelOpen(false);
      dc.onmessage = (event) => handleData(parsePeerMessage(event.data));

      // Un único MediaStream remoto con audio y video, sin importar cómo lleguen las pistas
      pc.ontrack = ({ track }) => {
        const remote = remoteStreamRef.current;
        if (!remote || pcRef.current !== pc) return;
        remote.getTracks().filter((t) => t.kind === track.kind).forEach((t) => remote.removeTrack(t));
        remote.addTrack(track);
        setRemoteStream(new MediaStream(remote.getTracks()));
      };

      pc.onicecandidate = ({ candidate }) => {
        if (candidate) socket?.emit('signal', { candidate });
      };

      pc.onnegotiationneeded = async () => {
        // Quien responde no ofrece nada hasta completar la primera negociación
        if (!initiatorRef.current && !pc.currentRemoteDescription) return;
        try {
          makingOfferRef.current = true;
          await pc.setLocalDescription();
          socket?.emit('signal', { description: pc.localDescription });
        } catch (err) {
          console.warn('[Video] Error creando oferta', err);
        } finally {
          makingOfferRef.current = false;
        }
      };

      pc.onconnectionstatechange = async () => {
        if (pcRef.current !== pc) return;
        switch (pc.connectionState) {
          case 'connected':
            setStatus('connected');
            try {
              setSecurityCode(
                await computeSecurityCode(pc.localDescription?.sdp, pc.currentRemoteDescription?.sdp)
              );
            } catch {
              setSecurityCode(null);
            }
            break;
          case 'disconnected':
            setStatus('reconnecting');
            break;
          case 'failed':
            setStatus('reconnecting');
            pc.restartIce(); // reintenta rutas (incluido TURN) sin cortar la llamada
            break;
          default:
            break;
        }
      };

      // Señales que llegaron antes de que existiera la conexión
      queued.forEach((msg) => enqueueSignalRef.current?.(msg));
    },
    [iceServers, iceTransportPolicy, closePeer, broadcastMediaState, handleData, attachLocalTracks]
  );

  /* ------------------------------ Señalización ----------------------------- */

  useEffect(() => {
    if (!enabled || !sessionId) return undefined;
    leavingRef.current = false;
    setStatus('connecting');
    setError('');

    const socket = io(SIGNALING_URL, {
      path: '/socket.io',
      auth: { token: getAuthToken() },
      transports: ['websocket', 'polling'],
      reconnectionDelayMax: 5000,
    });
    socketRef.current = socket;

    const join = () => {
      socket.emit('room:join', { sessionId }, (res) => {
        if (!res?.ok) {
          setStatus('error');
          setError(res?.reason || 'No se pudo entrar a la sala.');
          return;
        }
        selfRef.current = res.self;
        setSelf(res.self);
        const other = res.peers?.[0];
        if (other) {
          setPeer(other);
          createPeer(other, { initiator: true }); // llegué después: yo inicio la negociación
        } else {
          setPeer(null);
          setStatus('waiting');
        }
      });
    };

    socket.on('connect', () => {
      setSignalingOnline(true);
      join();
    });

    socket.on('connect_error', (err) => {
      setSignalingOnline(false);
      if (String(err?.message).startsWith('AUTH') || err?.message === 'ACCOUNT_BLOCKED') {
        setStatus('error');
        setError('Tu sesión expiró. Vuelve a iniciar sesión.');
        socket.disconnect();
      }
    });

    socket.on('disconnect', () => {
      setSignalingOnline(false);
    });

    socket.on('peer:joined', (other) => {
      setPeer(other);
      setPeerMedia({ mic: true, cam: true, screen: false });
      createPeer(other, { initiator: false }); // ya estaba en la sala: respondo a su oferta
    });

    socket.on('peer:left', () => {
      closePeer();
      setPeer(null);
      setRemoteStream(null);
      setStatus('waiting');
    });

    // El servidor cierra la sala a la hora límite de la sesión
    socket.on('room:closed', () => {
      leavingRef.current = true;
      closePeer();
      setStatus('closed');
      socket.disconnect();
    });

    socket.on('room:replaced', () => {
      closePeer();
      setStatus('replaced');
      socket.disconnect();
    });

    const processSignal = async ({ description, candidate }) => {
      const pc = pcRef.current;
      if (!pc) return;
      try {
        if (description) {
          const offerCollision =
            description.type === 'offer' &&
            (makingOfferRef.current || pc.signalingState !== 'stable');
          ignoreOfferRef.current = !politeRef.current && offerCollision;
          if (ignoreOfferRef.current) return;

          await pc.setRemoteDescription(description);
          if (description.type === 'offer') {
            if (pendingLocalTracksRef.current) {
              pendingLocalTracksRef.current = false;
              attachLocalTracks(pc);
            }
            await pc.setLocalDescription();
            socket.emit('signal', { description: pc.localDescription });
          }
        } else if (candidate) {
          try {
            await pc.addIceCandidate(candidate);
          } catch (err) {
            if (!ignoreOfferRef.current) throw err;
          }
        }
      } catch (err) {
        console.warn('[Video] Error de señalización', err);
      }
    };

    // Cola estricta: cada señal se procesa cuando terminó la anterior
    let chain = Promise.resolve();
    const enqueueSignal = (msg) => {
      chain = chain.then(() => processSignal(msg)).catch(() => {});
    };
    enqueueSignalRef.current = enqueueSignal;

    socket.on('signal', (msg) => {
      if (!pcRef.current) {
        pendingSignalsRef.current.push(msg);
        return;
      }
      enqueueSignal(msg);
    });

    const onUnload = () => socket.emit('room:leave');
    window.addEventListener('pagehide', onUnload);

    return () => {
      window.removeEventListener('pagehide', onUnload);
      if (!leavingRef.current) socket.emit('room:leave');
      socket.removeAllListeners();
      socket.disconnect();
      socketRef.current = null;
      enqueueSignalRef.current = null;
      pendingSignalsRef.current = [];
      closePeer();
    };
  }, [enabled, sessionId, createPeer, closePeer, attachLocalTracks]);

  /* ----------------------- Tiempo límite de conexión ----------------------- */

  // Si la conexión no se establece en 20 s, se informa la causa probable en lugar de esperar
  // indefinidamente: sin servidor de señalización ('server') o sin ruta de medios ('media').
  useEffect(() => {
    if (status === 'connected' || status === 'waiting' || status === 'ended' || status === 'closed' || status === 'error' || status === 'replaced' || status === 'idle') {
      setConnectionIssue(null);
      return undefined;
    }
    const t = setTimeout(() => {
      setConnectionIssue(status === 'connecting' ? 'server' : 'media');
    }, CONNECT_TIMEOUT_MS);
    return () => clearTimeout(t);
  }, [status, retryCount]);

  const retryConnection = useCallback(() => {
    setConnectionIssue(null);
    setRetryCount((n) => n + 1);
    const socket = socketRef.current;
    if (socket && !socket.connected) {
      socket.connect();
      return;
    }
    // Reinicia la búsqueda de rutas (incluido TURN) sin cerrar la llamada
    try {
      pcRef.current?.restartIce();
    } catch {
      /* conexión cerrada */
    }
  }, []);

  /* ------------------------- Estadísticas y calidad ------------------------ */

  useEffect(() => {
    if (status !== 'connected' && status !== 'reconnecting') return undefined;
    const timer = setInterval(async () => {
      const pc = pcRef.current;
      if (!pc) return;
      let report;
      try {
        report = await pc.getStats();
      } catch {
        return;
      }

      let pair = null;
      let bytesIn = 0;
      let bytesOut = 0;
      let packetsLost = 0;
      let packetsReceived = 0;
      let fps = null;
      report.forEach((s) => {
        if (s.type === 'transport' && s.selectedCandidatePairId) pair = report.get(s.selectedCandidatePairId);
        if (!pair && s.type === 'candidate-pair' && s.selected) pair = s;
        if (s.type === 'inbound-rtp') {
          bytesIn += s.bytesReceived || 0;
          packetsLost += s.packetsLost || 0;
          packetsReceived += s.packetsReceived || 0;
          if (s.kind === 'video' && s.framesPerSecond != null) fps = Math.round(s.framesPerSecond);
        }
        if (s.type === 'outbound-rtp') bytesOut += s.bytesSent || 0;
      });

      const now = performance.now();
      const prev = statsPrevRef.current;
      statsPrevRef.current = { now, bytesIn, bytesOut, packetsLost, packetsReceived };
      if (!prev) return;

      const seconds = Math.max(0.5, (now - prev.now) / 1000);
      const kbpsIn = Math.round(((bytesIn - prev.bytesIn) * 8) / 1000 / seconds);
      const kbpsOut = Math.round(((bytesOut - prev.bytesOut) * 8) / 1000 / seconds);
      const lostDelta = Math.max(0, packetsLost - prev.packetsLost);
      const recvDelta = Math.max(0, packetsReceived - prev.packetsReceived);
      const lossPct = lostDelta + recvDelta > 0 ? (lostDelta / (lostDelta + recvDelta)) * 100 : 0;
      const rttMs = pair?.currentRoundTripTime != null ? Math.round(pair.currentRoundTripTime * 1000) : null;

      const localCand = pair ? report.get(pair.localCandidateId) : null;
      const remoteCand = pair ? report.get(pair.remoteCandidateId) : null;
      const path = !pair
        ? null
        : localCand?.candidateType === 'relay' || remoteCand?.candidateType === 'relay'
          ? 'relay'
          : 'p2p';

      let quality = QUALITY.GOOD;
      if ((rttMs ?? 0) > 400 || lossPct > 8) quality = QUALITY.POOR;
      else if ((rttMs ?? 0) > 200 || lossPct > 3) quality = QUALITY.FAIR;

      // Video adaptativo: tras 2 lecturas malas baja calidad; tras 5 buenas la restaura
      const streak = qualityStreakRef.current;
      streak.poor = quality === QUALITY.POOR ? streak.poor + 1 : 0;
      streak.good = quality === QUALITY.GOOD ? streak.good + 1 : 0;
      const sender = videoSenderRef.current;
      if (sender?.track && ((streak.poor >= 2 && !streak.adapted) || (streak.good >= 5 && streak.adapted))) {
        const lower = !streak.adapted;
        try {
          const params = sender.getParameters();
          if (!params.encodings?.length) params.encodings = [{}];
          if (lower) {
            params.encodings[0].maxBitrate = LOW_BANDWIDTH.maxBitrate;
            if (!screenTrackRef.current) params.encodings[0].scaleResolutionDownBy = LOW_BANDWIDTH.scaleResolutionDownBy;
          } else {
            delete params.encodings[0].maxBitrate;
            params.encodings[0].scaleResolutionDownBy = 1;
          }
          await sender.setParameters(params);
          streak.adapted = lower;
        } catch {
          /* el navegador no soporta ajustar parámetros */
        }
      }

      setStats({ quality, path, rttMs, kbpsIn, kbpsOut, lossPct: Math.round(lossPct * 10) / 10, fps, adapted: streak.adapted });
    }, 2000);
    return () => clearInterval(timer);
  }, [status]);

  /* ------------------------------- Controles ------------------------------- */

  const updateMediaState = useCallback(
    (patch) => {
      mediaStateRef.current = { ...mediaStateRef.current, ...patch };
      broadcastMediaState();
    },
    [broadcastMediaState]
  );

  const toggleMic = useCallback(() => {
    const track = localStreamRef.current?.getAudioTracks()[0];
    if (!track) return;
    track.enabled = !track.enabled;
    setMicOn(track.enabled);
    updateMediaState({ mic: track.enabled });
  }, [updateMediaState]);

  const toggleCam = useCallback(() => {
    const track = localStreamRef.current?.getVideoTracks()[0];
    if (!track) return;
    track.enabled = !track.enabled;
    setCamOn(track.enabled);
    updateMediaState({ cam: track.enabled });
  }, [updateMediaState]);

  const stopScreenShare = useCallback(async () => {
    const screenTrack = screenTrackRef.current;
    screenTrackRef.current = null;
    screenTrack?.stop();
    setScreenSharing(false);
    const cameraTrack = localStreamRef.current?.getVideoTracks()[0] || null;
    try {
      await videoSenderRef.current?.replaceTrack(cameraTrack);
    } catch {
      /* conexión cerrada */
    }
    updateMediaState({ screen: false });
  }, [updateMediaState]);

  const startScreenShare = useCallback(async () => {
    if (!navigator.mediaDevices?.getDisplayMedia) {
      throw new Error('Tu navegador no permite compartir pantalla.');
    }
    const display = await navigator.mediaDevices.getDisplayMedia({
      video: { frameRate: { ideal: 15, max: 30 } },
      audio: false,
      // Evita compartir por error la propia pestaña de la llamada o el audio del sistema
      selfBrowserSurface: 'exclude',
      systemAudio: 'exclude',
      surfaceSwitching: 'include',
    });
    const track = display.getVideoTracks()[0];
    track.contentHint = 'detail'; // prioriza nitidez del texto (código, diapositivas)
    track.onended = () => stopScreenShare();
    screenTrackRef.current = track;
    setScreenSharing(true);

    const pc = pcRef.current;
    if (pc) {
      if (videoSenderRef.current) {
        await videoSenderRef.current.replaceTrack(track);
      } else {
        // Participante sin cámara: se agrega una pista nueva y se renegocia automáticamente
        videoSenderRef.current = pc.addTrack(track, localStreamRef.current || new MediaStream());
      }
    }
    updateMediaState({ screen: true });
    return track;
  }, [stopScreenShare, updateMediaState]);

  const sendChat = useCallback(
    (text) => {
      const clean = String(text || '').trim().slice(0, 2000);
      if (!clean) return false;
      const msg = { id: `${Date.now()}-${Math.random().toString(16).slice(2)}`, text: clean, at: Date.now() };
      if (!send('chat', msg)) return false;
      setMessages((prev) => [...prev, { ...msg, from: 'me' }]);
      return true;
    },
    [send]
  );

  const sendReaction = useCallback(
    (emoji) => {
      if (!REACTIONS.includes(emoji)) return;
      const now = Date.now();
      if (now - lastReactionRef.current < 350) return; // anti-spam local
      lastReactionRef.current = now;
      send('reaction', { emoji });
      pushReaction(emoji, 'me');
    },
    [send, pushReaction]
  );

  const toggleHand = useCallback(() => {
    handUpRef.current = !handUpRef.current;
    setHandUp(handUpRef.current);
    send('hand', { up: handUpRef.current });
  }, [send]);

  const leave = useCallback(() => {
    leavingRef.current = true;
    socketRef.current?.emit('room:leave');
    socketRef.current?.disconnect();
    screenTrackRef.current?.stop();
    screenTrackRef.current = null;
    closePeer();
    setStatus('ended');
  }, [closePeer]);

  return {
    status,
    error,
    signalingOnline,
    self,
    peer,
    remoteStream,
    peerMedia,
    micOn,
    camOn,
    screenSharing,
    messages,
    handUp,
    peerHandUp,
    reactions,
    securityCode,
    stats,
    dataChannelOpen,
    connectionIssue,
    retryConnection,
    toggleMic,
    toggleCam,
    startScreenShare,
    stopScreenShare,
    sendChat,
    toggleHand,
    sendReaction,
    send,
    subscribe,
    leave,
  };
}
