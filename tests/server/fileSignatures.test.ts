import { describe, expect, it } from 'vitest';
import {
  detectFileType,
  isSupportedFile,
  type SupportedFileType,
} from '../../server/lib/fileSignatures.js';

const validSignatures: {
  type: SupportedFileType;
  mimeType: string;
  bytes: Buffer;
}[] = [
  {
    type: 'jpeg',
    mimeType: 'image/jpeg',
    bytes: Buffer.from([0xff, 0xd8, 0xff, 0x00]),
  },
  {
    type: 'png',
    mimeType: 'image/png',
    bytes: Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
  },
  {
    type: 'webp',
    mimeType: 'image/webp',
    bytes: Buffer.from('RIFF0000WEBP'),
  },
  {
    type: 'webm',
    mimeType: 'audio/webm',
    bytes: Buffer.from([0x1a, 0x45, 0xdf, 0xa3]),
  },
  {
    type: 'wav',
    mimeType: 'audio/wav',
    bytes: Buffer.from('RIFF0000WAVE'),
  },
  { type: 'mp3', mimeType: 'audio/mpeg', bytes: Buffer.from('ID3') },
  { type: 'pdf', mimeType: 'application/pdf', bytes: Buffer.from('%PDF-1.7') },
];

describe('file signature detection', () => {
  it.each(validSignatures)('detects $type', ({ type, bytes }) => {
    expect(detectFileType(bytes)).toBe(type);
  });

  it.each([
    { bytes: Buffer.from([0xff, 0xd8]), mimeType: 'image/jpeg' },
    {
      bytes: Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a]),
      mimeType: 'image/png',
    },
    { bytes: Buffer.from('RIFF0000WEB'), mimeType: 'image/webp' },
    { bytes: Buffer.from([0x1a, 0x45, 0xdf]), mimeType: 'audio/webm' },
    { bytes: Buffer.from('RIFF0000WAV'), mimeType: 'audio/wav' },
    { bytes: Buffer.from('%PDF'), mimeType: 'application/pdf' },
    { bytes: Buffer.from([0xff]), mimeType: 'audio/mpeg' },
    { bytes: Buffer.from('ordinary text'), mimeType: 'text/plain' },
  ])('rejects short or unrecognized bytes for $mimeType', ({ bytes }) => {
    expect(detectFileType(bytes)).toBeUndefined();
  });

  it.each(validSignatures)(
    'requires the $type MIME type to match its signature',
    ({ bytes, mimeType }) => {
      const mismatchedMimeType =
        mimeType === 'application/pdf' ? 'image/jpeg' : 'application/pdf';
      expect(isSupportedFile(bytes, mimeType)).toBe(true);
      expect(isSupportedFile(bytes, mismatchedMimeType)).toBe(false);
    },
  );

  it.each([
    ['audio/wav', 'RIFF0000WAVE'],
    ['audio/x-wav', 'RIFF0000WAVE'],
    ['audio/wave', 'RIFF0000WAVE'],
    ['audio/mpeg', 'ID3'],
    ['audio/mp3', 'ID3'],
  ])('accepts the declared MIME alias %s', (mimeType, signature) => {
    expect(isSupportedFile(Buffer.from(signature), mimeType)).toBe(true);
  });

  it('matches MIME values case-insensitively and rejects a spoofed type', () => {
    const pdf = Buffer.from('%PDF-1.7');

    expect(isSupportedFile(pdf, 'APPLICATION/PDF')).toBe(true);
    expect(isSupportedFile(pdf, 'image/jpeg')).toBe(false);
  });

  it('detects an MP3 frame header without an ID3 tag', () => {
    expect(detectFileType(Buffer.from([0xff, 0xfb, 0x90, 0x64]))).toBe('mp3');
  });
});
