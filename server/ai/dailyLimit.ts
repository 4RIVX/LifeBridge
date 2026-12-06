export interface DailyAnalyzeCounter {
  tryAcquire(limit: number): boolean;
}

/** Enforces one analysis allowance per UTC day for a server process. */
export function createDailyAnalyzeCounter(
  now: () => Date = () => new Date(),
): DailyAnalyzeCounter {
  let day: string | undefined;
  let used = 0;

  return {
    tryAcquire(limit) {
      const currentDay = now().toISOString().slice(0, 10);
      if (currentDay !== day) {
        day = currentDay;
        used = 0;
      }
      if (used >= limit) {
        return false;
      }
      used += 1;
      return true;
    },
  };
}

export const dailyAnalyzeCounter = createDailyAnalyzeCounter();
