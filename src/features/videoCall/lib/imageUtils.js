/**
 * Preparación de imágenes pegadas en la pizarra.
 *
 * La imagen se decodifica y se vuelve a dibujar en un canvas: así se reduce su tamaño para
 * enviarla rápido y, sobre todo, se descartan sus metadatos (EXIF: ubicación GPS, cámara,
 * fecha), que nunca salen del equipo de quien la pega.
 */

const MAX_INPUT_BYTES = 15 * 1024 * 1024;
const MAX_OUTPUT_CHARS = 2_200_000; // base64 (≈ 1,6 MB)
const ATTEMPTS = [
  { side: 1600, quality: 0.86 },
  { side: 1280, quality: 0.8 },
  { side: 1024, quality: 0.72 },
  { side: 800, quality: 0.65 },
];

export async function prepareImage(file) {
  if (!file || !file.type?.startsWith('image/')) throw new Error('El contenido pegado no es una imagen.');
  if (file.size > MAX_INPUT_BYTES) throw new Error('La imagen es demasiado grande (máximo 15 MB).');

  let bitmap;
  try {
    bitmap = await createImageBitmap(file);
  } catch {
    throw new Error('No se pudo leer la imagen.');
  }

  try {
    for (const { side, quality } of ATTEMPTS) {
      const scale = Math.min(1, side / Math.max(bitmap.width, bitmap.height));
      const width = Math.max(1, Math.round(bitmap.width * scale));
      const height = Math.max(1, Math.round(bitmap.height * scale));
      const canvas = document.createElement('canvas');
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext('2d');
      ctx.fillStyle = '#FFFFFF'; // la pizarra es blanca: las transparencias quedan sobre blanco
      ctx.fillRect(0, 0, width, height);
      ctx.drawImage(bitmap, 0, 0, width, height);
      const dataUrl = canvas.toDataURL('image/jpeg', quality);
      const base64 = dataUrl.slice(dataUrl.indexOf(',') + 1);
      if (base64.length <= MAX_OUTPUT_CHARS) return { mime: 'image/jpeg', base64, dataUrl, width, height };
    }
  } finally {
    bitmap.close?.();
  }
  throw new Error('La imagen es demasiado pesada para compartirla.');
}

/** Carga una imagen a partir de base64 ya validado. */
export function loadImage(mime, base64) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('Imagen inválida'));
    img.src = `data:${mime};base64,${base64}`;
  });
}
