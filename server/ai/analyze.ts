import { ActionCardSchema, LanguageCodeSchema } from '../domain/schemas.js';
import { getEmergencyNumbers } from '../domain/emergencyNumbers.js';
import type {
  ActionCard,
  ActionLens,
  LanguageCode,
} from '../domain/schemas.js';
import { getServerConfig } from '../config.js';
import type { ServerConfig } from '../config.js';
import { verify } from '../domain/verifier.js';
import { createFallbackCard } from './fallback.js';
import { generateGeminiCard, generateGroundedGeminiCard } from './gemini.js';
import type { GeminiAttachment, GeminiClient } from './gemini.js';

/** Verified result plus provenance and diagnostics for one analysis request. */
export interface AnalysisResult {
  card: ReturnType<typeof verify>['card'];
  droppedFields: ReturnType<typeof verify>['droppedFields'];
  warnings: string[];
  source: 'gemini' | 'fallback';
  groundedEvidence?: string;
  sourceUrls?: string[];
}

/** Optional dependencies and attachment data used by the shared analyzer. */
export interface AnalyzeOptions {
  client?: GeminiClient;
  attachment?: GeminiAttachment;
}

/** Runs Gemini when available and returns verified output from its fallback otherwise.
 * @param input User-provided text to analyze.
 * @param lens Safety and presentation perspective for the result.
 * @param language Supported response language code.
 * @param options Optional Gemini client and validated attachment.
 */
export async function analyze(
  input: string,
  lens: ActionLens,
  language: LanguageCode,
  options: AnalyzeOptions = {},
): Promise<AnalysisResult> {
  const languageCode = LanguageCodeSchema.parse(language);
  const config = getServerConfig();
  if (
    process.env.DEMO_MODE?.trim().toLowerCase() === 'true' ||
    (!options.client && !process.env.GEMINI_API_KEY?.trim())
  ) {
    return analyzeWithFallback(
      input,
      lens,
      languageCode,
      Boolean(options.attachment),
      config,
    );
  }

  if (lens === 'crisis' && !options.attachment) {
    try {
      const grounded = await generateGroundedGeminiCard(
        input,
        languageCode,
        options.client,
      );
      const parsedCard = ActionCardSchema.parse(grounded.card);
      if (parsedCard.lens !== lens) {
        throw new Error('Gemini returned an unexpected action lens');
      }
      return {
        ...verify(
          input,
          parsedCard,
          config.lowConfidenceThreshold,
          grounded.groundedEvidence,
        ),
        source: 'gemini',
        groundedEvidence: grounded.groundedEvidence,
        sourceUrls: grounded.sourceUrls,
      };
    } catch {
      // Search grounding is optional; fall through to the existing Gemini path.
    }
  }

  try {
    const rawCard = await generateGeminiCard(
      input,
      lens,
      languageCode,
      options.attachment,
      options.client,
    );
    const parsedCard = ActionCardSchema.parse(rawCard);
    if (parsedCard.lens !== lens) {
      throw new Error('Gemini returned an unexpected action lens');
    }
    return {
      ...verify(input, parsedCard, config.lowConfidenceThreshold),
      source: 'gemini',
    };
  } catch {
    return analyzeWithFallback(
      input,
      lens,
      languageCode,
      Boolean(options.attachment),
      config,
    );
  }
}

function analyzeWithFallback(
  input: string,
  lens: ActionLens,
  language: LanguageCode,
  hasAttachment: boolean,
  config: ServerConfig,
): AnalysisResult {
  const parsedCard = ActionCardSchema.parse(
    createFallbackCard(input, lens, language, hasAttachment, config),
  );
  const verified = verify(input, parsedCard, config.lowConfidenceThreshold);
  const emergencyActions: ActionCard['actions'] =
    hasAttachment && !input.trim()
      ? getEmergencyNumbers().map(({ label, phone }) => ({
          title: label,
          why: 'This number comes from the default emergency table; verify it works in your location.',
          priority: 'ROUTINE',
          kind: 'call',
          phone,
        }))
      : [];
  const card = emergencyActions.length
    ? {
        ...verified.card,
        actions: [...verified.card.actions, ...emergencyActions],
      }
    : verified.card;

  return { ...verified, card, source: 'fallback' };
}
