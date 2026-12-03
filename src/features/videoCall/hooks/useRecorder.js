import { useCallback, useRef, useState } from 'react';

/**
 * useRecorder — Grabación local de la tutoría (no se sube a ningún servidor).
 *
 * Compone en un <canvas> el video del otro participante a pantalla completa y el propio en
 * miniatura, mezcla el audio de ambos y lo graba con MediaRecorder. Al detener, el archivo
 * .webm se descarga en el equipo de quien grabó. El otro participante recibe un aviso visible
 * mientras dure la grabación (transparencia y consentimiento).
 */

function pickMimeType() {
  const candidates = ['video/webm;codecs=vp9,opus', 'video/webm;codecs=vp8,opus', 'video/webm'];
  return candidates.find((t) => window.MediaRecorder?.isTypeSupported?.(t)) || '';
}

function drawCover(ctx, video, x, y, w, h) {
  const vw = video.videoWidth;
  const vh = video.videoHeight;
  if (!vw || !vh) return;
  const scale = Math.max(w / vw, h / vh);
  const sw = w / scale;
  const sh = h / scale;
  ctx.drawImage(video, (vw - sw) / 2, (vh - sh) / 2, sw, sh, x, y, w, h);
}

export const RECORDING_SUPPORTED =
  typeof window !== 'undefined' && !!window.MediaRecorder && !!HTMLCanvasElement.prototype.captureStream;

export function useRecorder({ fileName = 'tutoria' } = {}) {
  const [recording, setRecording] = useState(false);
  const [elapsed, setElapsed] = useState(0);
  const stateRef = useRef(null);

  const start = useCallback(({ localStream, remoteStream, title }) => {
    if (!RECORDING_SUPPORTED) throw new Error('Tu navegador no permite grabar.');
    const W = 1280;
    const H = 720;
    const canvas = document.createElement('canvas');
    canvas.width = W;
    canvas.height = H;
    const ctx = canvas.getContext('2d');

    const makeVideo = (stream) => {
      if (!stream) return null;
      const v = document.createElement('video');
      v.muted = true;
      v.playsInline = true;
      v.srcObject = stream;
      v.play().catch(() => {});
      return v;
    };
    const remoteVideo = makeVideo(remoteStream);
    const localVideo = makeVideo(localStream);

    const startedAt = Date.now();
    const draw = () => {
      ctx.fillStyle = '#14132A';
      ctx.fillRect(0, 0, W, H);
      if (remoteVideo) drawCover(ctx, remoteVideo, 0, 0, W, H);
      if (localVideo) {
        const pw = 320;
        const ph = 180;
        ctx.save();
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 3;
        drawCover(ctx, localVideo, W - pw - 24, H - ph - 24, pw, ph);
        ctx.strokeRect(W - pw - 24, H - ph - 24, pw, ph);
        ctx.restore();
      }
      ctx.fillStyle = 'rgba(0,0,0,0.45)';
      ctx.fillRect(0, 0, W, 40);
      ctx.fillStyle = '#fff';
      ctx.font = '600 18px "Source Sans 3", system-ui, sans-serif';
      ctx.fillText(title || 'Tutoría entre Pares · ULima', 16, 26);
      const secs = Math.floor((Date.now() - startedAt) / 1000);
      const stamp = `● REC ${String(Math.floor(secs / 60)).padStart(2, '0')}:${String(secs % 60).padStart(2, '0')}`;
      ctx.fillStyle = '#FF5A52';
      ctx.fillText(stamp, W - 130, 26);
    };
    // setInterval (y no requestAnimationFrame) para seguir grabando si la pestaña pierde el foco
    const drawTimer = setInterval(draw, 1000 / 15);

    // Mezcla del audio de ambos participantes
    const audioCtx = new AudioContext();
    const destination = audioCtx.createMediaStreamDestination();
    [localStream, remoteStream].forEach((s) => {
      if (s?.getAudioTracks().length) audioCtx.createMediaStreamSource(s).connect(destination);
    });

    const output = new MediaStream([
      ...canvas.captureStream(15).getVideoTracks(),
      ...destination.stream.getAudioTracks(),
    ]);
    const mimeType = pickMimeType();
    const recorder = new MediaRecorder(output, mimeType ? { mimeType, videoBitsPerSecond: 1_500_000 } : undefined);
    const chunks = [];
    recorder.ondataavailable = (e) => e.data.size && chunks.push(e.data);
    recorder.onstop = () => {
      const blob = new Blob(chunks, { type: 'video/webm' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `${fileName}-${new Date().toISOString().slice(0, 16).replace(/[:T]/g, '-')}.webm`;
      a.click();
      setTimeout(() => URL.revokeObjectURL(url), 10_000);
    };
    recorder.start(1000);

    const tick = setInterval(() => setElapsed(Math.floor((Date.now() - startedAt) / 1000)), 1000);
    stateRef.current = { recorder, drawTimer, tick, audioCtx, output, videos: [remoteVideo, localVideo] };
    setElapsed(0);
    setRecording(true);
  }, [fileName]);

  const stop = useCallback(() => {
    const st = stateRef.current;
    if (!st) return;
    stateRef.current = null;
    clearInterval(st.drawTimer);
    clearInterval(st.tick);
    if (st.recorder.state !== 'inactive') st.recorder.stop();
    st.output.getVideoTracks().forEach((t) => t.stop());
    st.audioCtx.close().catch(() => {});
    st.videos.forEach((v) => v && (v.srcObject = null));
    setRecording(false);
  }, []);

  return { supported: RECORDING_SUPPORTED, recording, elapsed, start, stop };
}
