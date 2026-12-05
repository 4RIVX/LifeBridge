import type { Urgency } from '../schemas.js';

export interface RedFlagRule {
  id: string;
  label: string;
  keywords: readonly string[];
  urgency: Urgency;
}

export interface RedFlagMatch {
  id: string;
  label: string;
  urgency: Urgency;
}
