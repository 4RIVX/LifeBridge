import { afterEach, describe, expect, it, vi } from 'vitest';
import { prepareUpload } from '../../src/lib/prepareUpload';

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe('prepareUpload', () => {
  it('leaves non-image files unchanged', async () => {
    const file = new File(['document'], 'note.pdf', {
      type: 'application/pdf',
    });
    const createBitmap = vi.fn();
    vi.stubGlobal('createImageBitmap', createBitmap);

    await expect(prepareUpload(file)).resolves.toBe(file);
    expect(createBitmap).not.toHaveBeenCalled();
  });

  it('explains when image preparation is unavailable', async () => {
    const file = new File(['image'], 'scene.png', { type: 'image/png' });
    vi.stubGlobal('createImageBitmap', undefined);

    await expect(prepareUpload(file)).rejects.toThrow(
      'This browser cannot prepare images for upload.',
    );
  });

  it('reports image decoding failures without leaking browser details', async () => {
    const file = new File(['image'], 'scene.png', { type: 'image/png' });
    vi.stubGlobal(
      'createImageBitmap',
      vi.fn().mockRejectedValue(new Error('internal decoder detail')),
    );

    await expect(prepareUpload(file)).rejects.toThrow(
      'This image could not be opened. Try another file.',
    );
  });

  it('preserves images that already fit within the maximum dimensions', async () => {
    const file = new File(['image'], 'small.png', { type: 'image/png' });
    const close = vi.fn();
    vi.stubGlobal(
      'createImageBitmap',
      vi.fn().mockResolvedValue({ width: 1200, height: 900, close }),
    );

    await expect(prepareUpload(file)).resolves.toBe(file);
    expect(close).toHaveBeenCalledOnce();
  });

  it('downscales large images so neither dimension exceeds 1600px', async () => {
    const file = new File(['image'], 'large.png', { type: 'image/png' });
    const bitmap = { width: 3200, height: 2000, close: vi.fn() };
    const drawImage = vi.fn();
    const context = { drawImage } as unknown as CanvasRenderingContext2D;
    vi.stubGlobal('createImageBitmap', vi.fn().mockResolvedValue(bitmap));
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(
      context,
    );
    vi.spyOn(HTMLCanvasElement.prototype, 'toBlob').mockImplementation(
      (callback) => callback(new Blob(['resized'], { type: 'image/png' })),
    );

    const prepared = await prepareUpload(file);

    expect(prepared).not.toBe(file);
    expect(prepared.name).toBe('large.png');
    expect(prepared.type).toBe('image/png');
    expect(drawImage).toHaveBeenCalledWith(bitmap, 0, 0, 1600, 1000);
    expect(bitmap.close).toHaveBeenCalledOnce();
  });

  it('reports an unavailable canvas context and still closes the bitmap', async () => {
    const file = new File(['image'], 'large.png', { type: 'image/png' });
    const bitmap = { width: 3200, height: 2000, close: vi.fn() };
    vi.stubGlobal('createImageBitmap', vi.fn().mockResolvedValue(bitmap));
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(null);

    await expect(prepareUpload(file)).rejects.toThrow(
      'This image could not be prepared for upload.',
    );
    expect(bitmap.close).toHaveBeenCalledOnce();
  });

  it('rejects when the canvas cannot create a blob', async () => {
    const file = new File(['image'], 'large.png', { type: 'image/png' });
    const bitmap = { width: 3200, height: 2000, close: vi.fn() };
    vi.stubGlobal('createImageBitmap', vi.fn().mockResolvedValue(bitmap));
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue({
      drawImage: vi.fn(),
    } as unknown as CanvasRenderingContext2D);
    vi.spyOn(HTMLCanvasElement.prototype, 'toBlob').mockImplementation(
      (callback) => callback(null),
    );

    await expect(prepareUpload(file)).rejects.toThrow(
      'This image could not be prepared for upload.',
    );
    expect(bitmap.close).toHaveBeenCalledOnce();
  });

  it.each(['image/jpeg', 'image/webp'] as const)(
    'uses compressed output and preserves the source MIME type when the blob omits one (%s)',
    async (mimeType) => {
      const file = new File(['image'], 'large-image', { type: mimeType });
      const bitmap = { width: 3200, height: 2000, close: vi.fn() };
      const toBlob = vi
        .spyOn(HTMLCanvasElement.prototype, 'toBlob')
        .mockImplementation((callback) => callback(new Blob(['resized'])));
      vi.stubGlobal('createImageBitmap', vi.fn().mockResolvedValue(bitmap));
      vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue({
        drawImage: vi.fn(),
      } as unknown as CanvasRenderingContext2D);

      const prepared = await prepareUpload(file);

      expect(prepared.type).toBe(mimeType);
      expect(toBlob.mock.calls[0]?.[2]).toBe(0.9);
      expect(bitmap.close).toHaveBeenCalledOnce();
    },
  );
});
