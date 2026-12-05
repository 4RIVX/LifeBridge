import type { Action, ActionLens } from '../schemas.js';
import type { RedFlagRule } from '../rules/types.js';

export type DefaultAction = Pick<Action, 'title' | 'why' | 'kind'>;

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
