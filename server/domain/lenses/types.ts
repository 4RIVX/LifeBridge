import type { Action, ActionLens } from '@shared/schemas';
import type { RedFlagRule } from '../rules/types.js';

/** Minimal action template that a lens can safely customize. */
export type DefaultAction = Pick<Action, 'title' | 'why' | 'kind'>;

/** Prompt, verification, and fallback policy for one analysis lens. */
export interface LensConfig {
  lens: ActionLens;
  promptAddendum: string;
  schemaHints: {
    summary: string;
    fields: string;
    redFlags: string;
    actions: string;
  };
  rules: readonly RedFlagRule[];
  defaultActions: {
    routine: readonly DefaultAction[];
    redFlag: readonly DefaultAction[];
  };
}
