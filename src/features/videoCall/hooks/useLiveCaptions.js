import { useCallback, useEffect, useRef, useState } from 'react';

/**
 * useLiveCaptions — Subtítulos en vivo y transcripción de la tutoría.
 *
 * Usa el reconocimiento de voz del propio navegador (Web Speech API, gratis, sin servidor).
 * Cada participante transcribe SU micrófono y envía el texto al otro por el canal de datos
 * cifrado; así ambos ven los subtítulos de los dos y obtienen la transcripción completa.
 * Disponible en Chrome y Edge.
 *
 * Privacidad: el reconocimiento de voz del navegador puede procesar el audio en los servidores
 * de su proveedor (Google en Chrome, Microsoft en Edge). Por eso se activa solo con
 * consentimiento explícito y el otro participante ve un aviso mientras esté activo.
 */

const SpeechRecognitionImpl =
  typeof window !== 'undefined' ? window.SpeechRecognition || window.webkitSpeechRecognition : null;

export const CAPTIONS_SUPPORTED = !!SpeechRecognitionImpl;

export function useLiveCaptions({ send, subscribe, selfName, peerName, micOn }) {
  const [enabled, setEnabled] = useState(false);
  const [myLine, setMyLine] = useState('');
  const [peerLine, setPeerLine] = useState('');
  const [transcript, setTranscript] = useState([]);
  const [peerEnabled, setPeerEnabled] = useState(false);
  const recognitionRef = useRef(null);
  const enabledRef = useRef(false);
  const clearTimers = useRef({});

  const fade = (who, setter) => {
    clearTimeout(clearTimers.current[who]);
    clearTimers.current[who] = setTimeout(() => setter(''), 4000);
  };

  // Subtítulos que llegan del otro participante
  useEffect(
    () =>
      subscribe((msg) => {
        if (msg.type === '__open') send('captions:state', { on: enabledRef.current });
        if (msg.type === 'captions:state') setPeerEnabled(msg.on);
        if (msg.type !== 'caption') return;
        setPeerLine(msg.text);
        fade('peer', setPeerLine);
        if (msg.final) {
          setTranscript((prev) => [...prev, { who: peerName || 'Participante', text: msg.text, at: msg.at || Date.now() }]);
        }
      }),
    [subscribe, send, peerName]
  );

  const stop = useCallback(() => {
    if (enabledRef.current) send('captions:state', { on: false });
    enabledRef.current = false;
    setEnabled(false);
    try {
      recognitionRef.current?.stop();
    } catch {
      /* ya detenido */
    }
    recognitionRef.current = null;
  }, [send]);

  const start = useCallback(() => {
    if (!SpeechRecognitionImpl) return;
    const recognition = new SpeechRecognitionImpl();
    recognition.lang = 'es-PE';
    recognition.continuous = true;
    recognition.interimResults = true;

    recognition.onresult = (event) => {
      for (let i = event.resultIndex; i < event.results.length; i += 1) {
        const result = event.results[i];
        const text = result[0].transcript.trim();
        if (!text) continue;
        const final = result.isFinal;
        setMyLine(text);
        fade('me', setMyLine);
        send('caption', { text, final, at: Date.now() });
        if (final) {
          setTranscript((prev) => [...prev, { who: selfName || 'Yo', text, at: Date.now() }]);
        }
      }
    };
    // El navegador corta el reconocimiento tras silencios largos: se reinicia solo
    recognition.onend = () => {
      if (enabledRef.current) {
        try {
          recognition.start();
        } catch {
          /* se reintentará en el próximo onend */
        }
      }
    };
    recognition.onerror = (event) => {
      if (event.error === 'not-allowed' || event.error === 'service-not-allowed') stop();
    };

    recognitionRef.current = recognition;
    enabledRef.current = true;
    setEnabled(true);
    send('captions:state', { on: true });
    try {
      recognition.start();
    } catch {
      /* ya iniciado */
    }
  }, [send, selfName, stop]);

  // Con el micrófono silenciado no se transcribe
  useEffect(() => {
    if (!enabledRef.current) return;
    if (!micOn) {
      try {
        recognitionRef.current?.stop();
      } catch {
        /* noop */
      }
    } else {
      try {
        recognitionRef.current?.start();
      } catch {
        /* ya activo */
      }
    }
  }, [micOn]);

  // Al desmontar se detiene el reconocimiento (sin depender de que `stop` cambie)
  const stopRef = useRef(stop);
  stopRef.current = stop;
  useEffect(() => () => stopRef.current(), []);

  const toggle = useCallback(() => (enabledRef.current ? stop() : start()), [start, stop]);

  const clearTranscript = useCallback(() => setTranscript([]), []);

  return {
    supported: CAPTIONS_SUPPORTED,
    enabled,
    peerEnabled,
    start,
    stop,
    toggle,
    myLine,
    peerLine,
    transcript,
    clearTranscript,
  };
}

export function transcriptToText(transcript, header = '') {
  const lines = transcript.map((t) => {
    const time = new Date(t.at).toLocaleTimeString('es-PE', { hour: '2-digit', minute: '2-digit' });
    return `[${time}] ${t.who}: ${t.text}`;
  });
  return [header, ...lines].filter(Boolean).join('\n');
}
