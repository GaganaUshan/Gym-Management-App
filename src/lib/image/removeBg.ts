'use client';

/**
 * Resize and compress a transparent Blob (PNG/WebP/JPG) into a compact data URL
 * suitable for instant preview and Firestore user preferences storage (< 220 KB).
 */
async function blobToOptimizedDataUrl(blob: Blob, maxDimension = 420): Promise<string> {
  const objectUrl = URL.createObjectURL(blob);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error('Could not decode image.'));
      el.src = objectUrl;
    });

    const scale = Math.min(1, maxDimension / Math.max(img.width, img.height));
    const width = Math.max(1, Math.round(img.width * scale));
    const height = Math.max(1, Math.round(img.height * scale));

    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('Canvas not supported.');

    ctx.clearRect(0, 0, width, height);
    ctx.drawImage(img, 0, 0, width, height);

    // Prefer transparent WebP for small size; fall back to PNG if unsupported
    const webp = canvas.toDataURL('image/webp', 0.84);
    if (webp.startsWith('data:image/webp') && webp.length < 280_000) {
      return webp;
    }
    return canvas.toDataURL('image/png');
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}

/**
 * Lazy-loads @imgly/background-removal ONLY when the user uploads a custom character,
 * removes the background on-device, and returns a compact transparent data URL.
 */
export async function processCustomCharacterImage(
  file: File,
  options: {
    removeBg: boolean;
    onProgress?: (status: string) => void;
  }
): Promise<string> {
  if (!options.removeBg) {
    options.onProgress?.('Optimizing image...');
    return blobToOptimizedDataUrl(file);
  }

  options.onProgress?.('Loading on-device AI model (first run may take a few seconds)...');
  const { removeBackground } = await import('@imgly/background-removal');

  const resultBlob = await removeBackground(file, {
    progress: (_key: string, current: number, total: number) => {
      if (total > 0) {
        const pct = Math.min(99, Math.round((current / total) * 100));
        options.onProgress?.(`Removing background... ${pct}%`);
      }
    },
  });

  options.onProgress?.('Finalizing transparent cutout...');
  return blobToOptimizedDataUrl(resultBlob);
}
