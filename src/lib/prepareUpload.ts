const MAX_IMAGE_DIMENSION = 1600;

/** Downscales large images before upload while leaving other files untouched.
 * @param file User-selected file to prepare for the API size limit.
 */
export async function prepareUpload(file: File): Promise<File> {
  if (!file.type.startsWith('image/')) {
    return file;
  }

  if (typeof createImageBitmap !== 'function') {
    throw new Error('This browser cannot prepare images for upload.');
  }

  let bitmap: ImageBitmap;
  try {
    bitmap = await createImageBitmap(file);
  } catch {
    throw new Error('This image could not be opened. Try another file.');
  }

  try {
    if (
      bitmap.width <= MAX_IMAGE_DIMENSION &&
      bitmap.height <= MAX_IMAGE_DIMENSION
    ) {
      return file;
    }

    const scale = Math.min(
      MAX_IMAGE_DIMENSION / bitmap.width,
      MAX_IMAGE_DIMENSION / bitmap.height,
    );
    const canvas = document.createElement('canvas');
    canvas.width = Math.max(1, Math.round(bitmap.width * scale));
    canvas.height = Math.max(1, Math.round(bitmap.height * scale));
    const context = canvas.getContext('2d');
    if (!context) {
      throw new Error('This image could not be prepared for upload.');
    }
    context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);

    const blob = await new Promise<Blob>((resolve, reject) => {
      canvas.toBlob(
        (result) => {
          if (result) {
            resolve(result);
          } else {
            reject(new Error('This image could not be prepared for upload.'));
          }
        },
        file.type,
        file.type === 'image/jpeg' || file.type === 'image/webp'
          ? 0.9
          : undefined,
      );
    });

    return new File([blob], file.name, { type: blob.type || file.type });
  } finally {
    bitmap.close();
  }
}
