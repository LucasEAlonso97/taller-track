const MAX_SIDE = 2000;
const SHRINK_FROM_BYTES = 1.5 * 1024 * 1024;
const MAX_UPLOAD_BYTES = 5 * 1024 * 1024;

/** Medidas finales, sin agrandar ni deformar. */
export function fitWithin(
  width: number,
  height: number,
  maxSide = MAX_SIDE,
): { width: number; height: number } {
  const scale = Math.min(
    1,
    maxSide / Math.max(width, height),
  );

  return {
    width: Math.max(1, Math.round(width * scale)),
    height: Math.max(1, Math.round(height * scale)),
  };
}

async function shrink(file: File): Promise<File> {
  const bitmap = await createImageBitmap(file);

  try {
    const { width, height } = fitWithin(
      bitmap.width,
      bitmap.height,
    );

    const canvas =
      document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;

    const context = canvas.getContext('2d');

    if (!context) {
      return file;
    }

    // El JPG no tiene transparencia.
    context.fillStyle = '#ffffff';
    context.fillRect(0, 0, width, height);
    context.drawImage(bitmap, 0, 0, width, height);

    const blob = await new Promise<Blob | null>(
      (resolve) => {
        canvas.toBlob(resolve, 'image/jpeg', 0.85);
      },
    );

    if (!blob || blob.size >= file.size) {
      return file;
    }

    return new File(
      [blob],
      file.name.replace(/\.[^.]+$/, '') + '.jpg',
      { type: 'image/jpeg' },
    );
  } finally {
    bitmap.close();
  }
}

/**
 * Achica las fotos pesadas, como las de celular, para que
 * entren en el límite de la API y suban más rápido.
 */
export async function preparePhoto(
  file: File,
): Promise<File> {
  const photo =
    file.size > SHRINK_FROM_BYTES
      ? // Si el navegador no puede leerla, se intenta con la original.
        await shrink(file).catch(() => file)
      : file;

  if (photo.size > MAX_UPLOAD_BYTES) {
    throw new Error(
      `"${file.name}" pesa más de 5 MB y no se pudo achicar.`,
    );
  }

  return photo;
}
