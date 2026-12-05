import { describe, expect, it } from 'vitest';
import { getLensConfig } from '../../server/domain/lenses/index.js';
import type { ActionLens } from '../../server/domain/schemas.js';

const lenses: ActionLens[] = ['medical', 'emergency', 'crisis'];

describe('lens configurations', () => {
  it.each(lenses)('provides complete shared-pipeline config for %s', (lens) => {
    const config = getLensConfig(lens);

    expect(config.lens).toBe(lens);
    expect(config.promptAddendum).not.toBe('');
    expect(Object.values(config.schemaHints).every(Boolean)).toBe(true);
    expect(config.rules.length).toBeGreaterThan(0);
    expect(config.defaultActions.routine.length).toBeGreaterThan(0);
    expect(config.defaultActions.redFlag.length).toBeGreaterThan(0);
    expect(
      [...config.defaultActions.routine, ...config.defaultActions.redFlag].some(
        (action) => 'phone' in action,
      ),
    ).toBe(false);
  });
});
