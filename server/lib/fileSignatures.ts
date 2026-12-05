/** File formats accepted by the multipart analysis endpoint. */
export type SupportedFileType =
  'jpeg' | 'png' | 'webp' | 'webm' | 'wav' | 'mp3' | 'pdf';

interface FileSignature {
  type: SupportedFileType;
  mimeTypes: readonly string[];
  matches: (buffer: Buffer) => boolean;
}

const pngSignature = Buffer.from([
  0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a,
]);
const webmSignature = Buffer.from([0x1a, 0x45, 0xdf, 0xa3]);

const fileSignatures: readonly FileSignature[] = [
  {
    type: 'jpeg',
    mimeTypes: ['image/jpeg'],
    matches: (buffer) =>
      buffer.length >= 3 &&
      buffer[0] === 0xff &&
      buffer[1] === 0xd8 &&
      buffer[2] === 0xff,
  },
  {
    type: 'png',
    mimeTypes: ['image/png'],
    matches: (buffer) =>
      buffer.subarray(0, pngSignature.length).equals(pngSignature),
  },
  {
    type: 'webp',
    mimeTypes: ['image/webp'],
    matches: (buffer) =>
      buffer.length >= 12 &&
      buffer.toString('ascii', 0, 4) === 'RIFF' &&
      buffer.toString('ascii', 8, 12) === 'WEBP',
  },
  {
    type: 'webm',
    mimeTypes: ['audio/webm'],
    matches: (buffer) =>
      buffer.subarray(0, webmSignature.length).equals(webmSignature),
  },
  {
    type: 'wav',
    mimeTypes: ['audio/wav', 'audio/x-wav', 'audio/wave'],
    matches: (buffer) =>
      buffer.length >= 12 &&
      buffer.toString('ascii', 0, 4) === 'RIFF' &&
      buffer.toString('ascii', 8, 12) === 'WAVE',
  },
  {
    type: 'pdf',
    mimeTypes: ['application/pdf'],
    matches: (buffer) => buffer.toString('ascii', 0, 5) === '%PDF-',
  },
  {
    type: 'mp3',
    mimeTypes: ['audio/mpeg', 'audio/mp3'],
    matches: (buffer) =>
      buffer.toString('ascii', 0, 3) === 'ID3' ||
      (buffer.length >= 2 &&
        buffer[0] === 0xff &&
        (buffer[1] & 0xe0) === 0xe0 &&
        (buffer[1] & 0x06) !== 0),
  },
];

/** Identifies the format from bytes, without trusting the upload MIME header. */
export function detectFileType(buffer: Buffer): SupportedFileType | undefined {
  return fileSignatures.find((signature) => signature.matches(buffer))?.type;
}

/** Requires both a recognized signature and its corresponding declared MIME type. */
export function isSupportedFile(buffer: Buffer, mimeType: string): boolean {
  const fileType = detectFileType(buffer);
  const signature = fileSignatures.find(({ type }) => type === fileType);
  return signature?.mimeTypes.includes(mimeType.toLowerCase()) ?? false;
}
