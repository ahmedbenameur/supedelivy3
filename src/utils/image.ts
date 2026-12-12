import type { SyntheticEvent } from 'react';

/** Tailles / qualités visées (≈ 60–120 Ko pour la grande image, ≈ 10–25 Ko pour la miniature). */
export const IMAGE_PRESETS = {
  product: { full: { maxSide: 800, quality: 0.75 }, thumb: { maxSide: 320, quality: 0.7 } },
  restaurant: { full: { maxSide: 1200, quality: 0.75 }, thumb: { maxSide: 400, quality: 0.7 } },
} as const;

/**
 * URL de la miniature d'une image stockée chez nous (<nom>.jpg -> <nom>_thumb.jpg).
 * Les images de démo (Unsplash...) sont renvoyées telles quelles.
 */
export function thumbUrl(url: string | undefined): string {
  if (!url) return '';
  const ours = url.includes('/storage/v1/object/public/images/') || url.startsWith('/uploads/');
  if (!ours || /_thumb\.jpg$/i.test(url)) return url;
  return url.replace(/\.(jpg|jpeg|png|webp)$/i, '_thumb.jpg');
}

/**
 * onError pour une <img src={thumbUrl(full)}> : essaie d'abord la grande image,
 * puis appelle giveUp() (image par défaut) si elle échoue aussi.
 */
export function thumbFallback(full: string, giveUp: () => void) {
  return (e: SyntheticEvent<HTMLImageElement>) => {
    const img = e.currentTarget;
    if (img.dataset.triedFull !== '1' && thumbUrl(full) !== full) {
      img.dataset.triedFull = '1';
      img.src = full;
    } else {
      giveUp();
    }
  };
}

/** Redimensionne (côté max 1024 px) et compresse en JPEG 0.8 avant l'envoi. Les photos de téléphone font plusieurs Mo. */
export const ACCEPTED_IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp'];
export const MAX_SOURCE_BYTES = 25 * 1024 * 1024;

export async function compressImage(file: File, maxSide = 1024, quality = 0.8): Promise<Blob> {
  let source: ImageBitmap | HTMLImageElement;
  if (typeof createImageBitmap === 'function') {
    source = await createImageBitmap(file, { imageOrientation: 'from-image' } as ImageBitmapOptions);
  } else {
    source = await new Promise<HTMLImageElement>((resolve, reject) => {
      const url = URL.createObjectURL(file);
      const img = new Image();
      img.onload = () => {
        URL.revokeObjectURL(url);
        resolve(img);
      };
      img.onerror = () => {
        URL.revokeObjectURL(url);
        reject(new Error('decode'));
      };
      img.src = url;
    });
  }

  const w = 'naturalWidth' in source ? source.naturalWidth : source.width;
  const h = 'naturalHeight' in source ? source.naturalHeight : source.height;
  const scale = Math.min(1, maxSide / Math.max(w, h));
  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1, Math.round(w * scale));
  canvas.height = Math.max(1, Math.round(h * scale));
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('canvas');
  ctx.fillStyle = '#ffffff'; // évite un fond noir pour les PNG transparents
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.drawImage(source as CanvasImageSource, 0, 0, canvas.width, canvas.height);
  if ('close' in source) (source as ImageBitmap).close();

  return new Promise<Blob>((resolve, reject) => {
    canvas.toBlob((b) => (b ? resolve(b) : reject(new Error('encode'))), 'image/jpeg', quality);
  });
}
