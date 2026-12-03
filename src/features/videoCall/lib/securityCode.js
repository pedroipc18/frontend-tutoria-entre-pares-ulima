/**
 * Código de seguridad de la llamada (equivalente a los "números de seguridad" de Signal/WhatsApp).
 *
 * WebRTC cifra el audio, el video y el canal de datos con DTLS-SRTP. Cada navegador publica en
 * el SDP la huella (fingerprint) de su certificado DTLS. Ambos participantes calculan un SHA-256
 * sobre las dos huellas en orden canónico y lo muestran como 4 bloques de 5 dígitos.
 * Si los dos ven el mismo código, nadie (ni siquiera el servidor de señalización) se interpuso
 * en la conexión para descifrarla.
 */

export function extractFingerprints(sdp = '') {
  return [...sdp.matchAll(/^a=fingerprint:(\S+)\s+([0-9A-Fa-f:]+)/gm)].map(
    ([, algo, value]) => `${algo.toLowerCase()} ${value.toUpperCase()}`
  );
}

export async function computeSecurityCode(localSdp, remoteSdp, groups = 4) {
  const local = extractFingerprints(localSdp)[0];
  const remote = extractFingerprints(remoteSdp)[0];
  if (!local || !remote || !window.crypto?.subtle) return null;

  const material = [local, remote].sort().join('|');
  const digest = await window.crypto.subtle.digest('SHA-256', new TextEncoder().encode(material));
  const view = new DataView(digest);
  return Array.from({ length: groups }, (_, i) =>
    String(view.getUint32(i * 4) % 100000).padStart(5, '0')
  );
}
