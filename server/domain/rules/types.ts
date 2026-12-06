import type { Urgency } from '@shared/schemas';

/** Rule data used to detect a safety signal in normalized user content. */
export interface RedFlagRule {
  id: string;
  label: string;
  keywords: readonly string[];
  urgency: Urgency;
}

/** A matched safety signal with the urgency floor it contributes. */
export interface RedFlagMatch {
  id: string;
  label: string;
  urgency: Urgency;
}
