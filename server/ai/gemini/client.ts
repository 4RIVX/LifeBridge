import { GoogleGenAI } from '@google/genai';
import type {
  GenerateContentParameters,
  GenerateContentResponse,
  Schema,
} from '@google/genai';

/** Minimal Gemini client contract used by production and deterministic tests. */
export interface GeminiClient {
  /** Sends one schema-constrained generation request to the configured model. */
  generateContent(
    parameters: GenerateContentParameters,
  ): Promise<Pick<GenerateContentResponse, 'text'>>;
  /** Sends a stateless, schema-constrained crisis request with Google Search. */
  generateGroundedContent?(
    parameters: GroundedGenerateParameters,
  ): Promise<GroundedGenerateResponse>;
}

/** Inputs for crisis-only structured output grounded with Google Search. */
export interface GroundedGenerateParameters {
  model: string;
  input: string;
  systemInstruction: string;
  responseSchema: Schema;
  timeoutMs: number;
  maxAttempts: number;
}

/** Structured response text and citation URLs returned by an interaction. */
export interface GroundedGenerateResponse {
  text: string;
  sourceUrls: string[];
}

/** Validated upload bytes and their trusted media type for inline Gemini input. */
export interface GeminiAttachment {
  data: Buffer;
  mimeType: string;
}

/** Settings used to construct the SDK-backed Gemini client. */
export interface GeminiClientOptions {
  apiKey: string;
  timeoutMs: number;
  maxAttempts: number;
}

/** Request settings shared by text and Search-grounded generation. */
export interface GeminiGenerationOptions {
  client?: GeminiClient;
  timeoutMs: number;
  maxAttempts: number;
}

/** Creates the SDK adapter with bounded timeouts and retry counts. */
export function createGeminiClient({
  apiKey,
  timeoutMs,
  maxAttempts,
}: GeminiClientOptions): GeminiClient {
  const client = new GoogleGenAI({ apiKey });
  return {
    generateContent: (parameters) =>
      client.models.generateContent({
        ...parameters,
        config: {
          ...parameters.config,
          httpOptions: {
            timeout: timeoutMs,
            retryOptions: { attempts: maxAttempts },
          },
        },
      }),
    generateGroundedContent: async (parameters) => {
      const response = await client.interactions.create(
        {
          model: parameters.model,
          input: parameters.input,
          system_instruction: parameters.systemInstruction,
          tools: [{ type: 'google_search' }],
          response_format: {
            type: 'text',
            mime_type: 'application/json',
            schema: parameters.responseSchema,
          },
          store: false,
        },
        {
          timeout_ms: parameters.timeoutMs,
          retries: {
            strategy: 'attempt-count-backoff',
            maxRetries: parameters.maxAttempts - 1,
          },
        },
      );
      return {
        text: response.output_text ?? '',
        sourceUrls: collectSourceUrls(response.steps ?? []),
      };
    },
  };
}

/** Resolves the test override or creates a configured production client. */
export function resolveGeminiClient({
  client,
  apiKey,
  timeoutMs,
  maxAttempts,
}: GeminiGenerationOptions & { apiKey?: string }): GeminiClient {
  if (client) {
    return client;
  }
  if (!apiKey) {
    throw new Error('Gemini API key is not configured');
  }
  return createGeminiClient({ apiKey, timeoutMs, maxAttempts });
}

function collectSourceUrls(steps: NonNullable<unknown>[]) {
  const urls = steps
    .flatMap((step) => (isModelOutputStep(step) ? (step.content ?? []) : []))
    .flatMap((content) =>
      isTextContent(content) ? (content.annotations ?? []) : [],
    )
    .filter(isUrlCitation)
    .map((citation) => citation.url)
    .filter(isSecureSourceUrl);
  return [...new Set(urls)];
}

function isModelOutputStep(value: unknown): value is {
  type: 'model_output';
  content?: { type: string; annotations?: unknown[] }[];
} {
  return (
    typeof value === 'object' &&
    value !== null &&
    'type' in value &&
    value.type === 'model_output'
  );
}

function isTextContent(value: unknown): value is {
  type: 'text';
  annotations?: unknown[];
} {
  return (
    typeof value === 'object' &&
    value !== null &&
    'type' in value &&
    value.type === 'text'
  );
}

function isUrlCitation(
  value: unknown,
): value is { type: 'url_citation'; url: string } {
  return (
    typeof value === 'object' &&
    value !== null &&
    'type' in value &&
    value.type === 'url_citation' &&
    'url' in value &&
    typeof value.url === 'string'
  );
}

function isSecureSourceUrl(value: string): boolean {
  try {
    return new URL(value).protocol === 'https:';
  } catch {
    return false;
  }
}
