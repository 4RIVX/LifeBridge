import { ActionCardSchema } from '../domain/schemas.js';
import { getEmergencyNumbers } from '../domain/emergencyNumbers.js';
import type { ActionCard, ActionLens } from '../domain/schemas.js';
import { verify } from '../domain/verifier.js';
import { createFallbackCard } from './fallback.js';
import { generateGeminiCard } from './gemini.js';
import type { GeminiAttachment, GeminiClient } from './gemini.js';

export interface AnalysisResult {
  card: ReturnType<typeof verify>['card'];
  droppedFields: ReturnType<typeof verify>['droppedFields'];
  warnings: string[];
  source: 'gemini' | 'fallback';
}

export interface AnalyzeOptions {
  client?: GeminiClient;
  attachment?: GeminiAttachment;
}

export async function analyze(
  input: string,
  lens: ActionLens,
  language: string,
  options: AnalyzeOptions = {},
): Promise<AnalysisResult> {
  if (
    process.env.DEMO_MODE?.trim().toLowerCase() === 'true' ||
    (!options.client && !process.env.GEMINI_API_KEY?.trim())
  ) {
    return analyzeWithFallback(
      input,
      lens,
      language,
      Boolean(options.attachment),
    );
  }

  try {
    const rawCard = await generateGeminiCard(
      input,
      lens,
      language.trim() || 'English',
      options.attachment,
      options.client,
    );
    const parsedCard = ActionCardSchema.parse(rawCard);
    if (parsedCard.lens !== lens) {
      throw new Error('Gemini returned an unexpected action lens');
    }
    return { ...verify(input, parsedCard), source: 'gemini' };
  } catch {
    return analyzeWithFallback(
      input,
      lens,
      language,
      Boolean(options.attachment),
    );
  }
}

function analyzeWithFallback(
  input: string,
  lens: ActionLens,
  language: string,
  hasAttachment: boolean,
): AnalysisResult {
  const parsedCard = ActionCardSchema.parse(
    createFallbackCard(input, lens, language, hasAttachment),
  );
  const verified = verify(input, parsedCard);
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
