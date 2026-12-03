import { useEffect, useState } from 'react';

/**
 * useSpeaking — Detecta si alguien está hablando a partir del audio de un MediaStream.
 * Se usa para resaltar el recuadro de quien habla. Todo ocurre en el navegador.
 */
export function useSpeaking(stream, enabled = true) {
  const [speaking, setSpeaking] = useState(false);

  useEffect(() => {
    const track = stream?.getAudioTracks()[0];
    if (!track || !enabled || typeof AudioContext === 'undefined') {
      setSpeaking(false);
      return undefined;
    }
    const ctx = new AudioContext();
    const analyser = ctx.createAnalyser();
    analyser.fftSize = 512;
    ctx.createMediaStreamSource(new MediaStream([track])).connect(analyser);
    const data = new Uint8Array(analyser.fftSize);
    let lastLoud = 0;
    const timer = setInterval(() => {
      analyser.getByteTimeDomainData(data);
      let sum = 0;
      for (let i = 0; i < data.length; i += 1) {
        const v = (data[i] - 128) / 128;
        sum += v * v;
      }
      const rms = Math.sqrt(sum / data.length);
      const now = Date.now();
      if (rms > 0.035 && track.enabled) lastLoud = now;
      setSpeaking(now - lastLoud < 600);
    }, 120);
    return () => {
      clearInterval(timer);
      ctx.close().catch(() => {});
    };
  }, [stream, enabled]);

  return speaking;
}
