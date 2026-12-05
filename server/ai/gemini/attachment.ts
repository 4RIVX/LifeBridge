import type { GeminiAttachment } from './client.js';

/** Encodes validated upload bytes for Gemini's inline-data request part. */
export function createAttachmentParts(attachment?: GeminiAttachment) {
  return attachment
    ? [
        {
          inlineData: {
            mimeType: attachment.mimeType,
            // Gemini inline media uses base64 bytes and the validated MIME type.
            data: attachment.data.toString('base64'),
          },
        },
      ]
    : [];
}
