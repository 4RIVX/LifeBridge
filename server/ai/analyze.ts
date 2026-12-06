import {
  ActionCardSchema,
  LanguageCodeSchema,
  type ActionCard,
  type ActionLens,
  type LanguageCode,
} from '@shared/schemas';
import { getEmergencyNumbers } from '../domain/emergencyNumbers.js';
import { getServerConfig } from '../config.js';
import type { ServerConfig } from '../config.js';
import { verify } from '../domain/verifier.js';
import { dailyAnalyzeCounter } from './dailyLimit.js';
import type { DailyAnalyzeCounter } from './dailyLimit.js';
import { createFallbackCard } from './fallback.js';
import { generateGeminiCard, generateGroundedGeminiCard } from './gemini.js';
import type { GeminiAttachment, GeminiClient } from './gemini.js';

const dailyLimitNotice: Record<LanguageCode, string> = {
  en: 'Live analysis is paused for today because the shared daily limit has been reached. This card uses the deterministic fallback.',
  ta: 'பகிரப்பட்ட தினசரி வரம்பை எட்டியதால், இன்று நேரடி பகுப்பாய்வு நிறுத்தப்பட்டுள்ளது. இந்த அட்டை நிர்ணயிக்கப்பட்ட மாற்று முறையைப் பயன்படுத்துகிறது.',
  hi: 'साझा दैनिक सीमा पूरी हो गई है, इसलिए आज लाइव विश्लेषण रोक दिया गया है। यह कार्ड नियतात्मक वैकल्पिक विश्लेषण का उपयोग करता है।',
};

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
  dailyCounter?: DailyAnalyzeCounter;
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
  const context = {
    input,
    lens,
    language: LanguageCodeSchema.parse(language),
    options,
    config: getServerConfig(),
  };
  if (resolveMode(options) === 'fallback') {
    return runFallback(context);
  }
  const dailyCounter = options.dailyCounter ?? dailyAnalyzeCounter;
  if (!dailyCounter.tryAcquire(context.config.analyzeDailyGlobalLimit)) {
    return runFallback(context, dailyLimitNotice[context.language]);
  }
  try {
    return await runGemini(context);
  } catch {
    return runFallback(context);
  }
}

function resolveMode(options: AnalyzeOptions): 'gemini' | 'fallback' {
  return process.env.DEMO_MODE?.trim().toLowerCase() === 'true' ||
    (!options.client && !process.env.GEMINI_API_KEY?.trim())
    ? 'fallback'
    : 'gemini';
}

interface AnalyzerContext {
  input: string;
  lens: ActionLens;
  language: LanguageCode;
  options: AnalyzeOptions;
  config: ServerConfig;
}

async function runGemini(context: AnalyzerContext): Promise<AnalysisResult> {
  const { input, lens, language, options } = context;
  if (lens === 'crisis' && !options.attachment) {
    try {
      const grounded = await generateGroundedGeminiCard({
        input,
        language,
        client: options.client,
      });
      return finalizeCard({
        ...context,
        rawCard: grounded.card,
        groundedEvidence: grounded.groundedEvidence,
        sourceUrls: grounded.sourceUrls,
        source: 'gemini',
      });
    } catch {
      // Grounding is optional; ordinary Gemini generation remains available.
    }
  }
  const rawCard = await generateGeminiCard({
    input,
    lens,
    language,
    attachment: options.attachment,
    client: options.client,
  });
  return finalizeCard({ ...context, rawCard, source: 'gemini' });
}

function runFallback(
  context: AnalyzerContext,
  notice?: string,
): AnalysisResult {
  const { input, lens, language, options, config } = context;
  const rawCard = createFallbackCard({
    input,
    lens,
    language,
    hasAttachment: Boolean(options.attachment),
    config,
  });
  const verified = finalizeCard({
    ...context,
    rawCard,
    source: 'fallback',
  });
  const result = notice
    ? {
        ...verified,
        card: {
          ...verified.card,
          disclaimers: [...verified.card.disclaimers, notice],
        },
      }
    : verified;
  const emergencyActions: ActionCard['actions'] =
    options.attachment && !input.trim()
      ? getEmergencyNumbers().map(({ label, phone }) => ({
          title: label,
          why: 'This number comes from the default emergency table; verify it works in your location.',
          priority: 'ROUTINE',
          kind: 'call',
          phone,
        }))
      : [];
  return emergencyActions.length
    ? {
        ...result,
        card: {
          ...result.card,
          actions: [...result.card.actions, ...emergencyActions],
        },
      }
    : result;
}

interface FinalizeOptions extends AnalyzerContext {
  rawCard: unknown;
  source: 'gemini' | 'fallback';
  groundedEvidence?: string;
  sourceUrls?: string[];
}

function finalizeCard(options: FinalizeOptions): AnalysisResult {
  const parsedCard = ActionCardSchema.parse(options.rawCard);
  if (parsedCard.lens !== options.lens) {
    throw new Error('Gemini returned an unexpected action lens');
  }
  return {
    ...verify(
      options.input,
      parsedCard,
      options.config.lowConfidenceThreshold,
      options.groundedEvidence,
    ),
    source: options.source,
    ...(options.groundedEvidence
      ? { groundedEvidence: options.groundedEvidence }
      : {}),
    ...(options.sourceUrls ? { sourceUrls: options.sourceUrls } : {}),
  };
}
