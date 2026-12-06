import { describe, expect, it } from 'vitest';
import { createDailyAnalyzeCounter } from '../../server/ai/dailyLimit.js';

describe('daily analysis counter', () => {
  it('allows requests up to the configured cap and rejects later requests', () => {
    const counter = createDailyAnalyzeCounter();

    expect(counter.tryAcquire(2)).toBe(true);
    expect(counter.tryAcquire(2)).toBe(true);
    expect(counter.tryAcquire(2)).toBe(false);
    expect(counter.tryAcquire(2)).toBe(false);
  });

  it('resets when the UTC calendar day changes', () => {
    let now = new Date('2026-12-06T23:59:59.999Z');
    const counter = createDailyAnalyzeCounter(() => now);

    expect(counter.tryAcquire(1)).toBe(true);
    expect(counter.tryAcquire(1)).toBe(false);

    now = new Date('2026-12-07T00:00:00.000Z');
    expect(counter.tryAcquire(1)).toBe(true);
    expect(counter.tryAcquire(1)).toBe(false);
  });
});
