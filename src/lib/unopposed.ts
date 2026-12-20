/**
 * Rule for a position with ONE candidate (a YES / NO vote):
 *   - the candidate is ELECTED only with MORE THAN 50% YES votes;
 *   - exactly 50% (or less) is NOT elected;
 *   - with no votes yet there is no result.
 *
 * Decided with whole-number maths (yes * 2 > total) so rounding can never
 * change an outcome.
 */
export interface UnopposedOutcome {
  total: number;
  yesPercent: number;
  noPercent: number;
  isElected: boolean;
}

function percent(part: number, total: number): number {
  if (total <= 0) return 0;
  const p = Math.round((part / total) * 1000) / 10;
  // Never let rounding make a non-50/50 result *display* as exactly 50%.
  if (p === 50 && part * 2 !== total) return part * 2 > total ? 50.1 : 49.9;
  return p;
}

export function unopposedOutcome(yes: number, no: number): UnopposedOutcome {
  const total = yes + no;
  return {
    total,
    yesPercent: percent(yes, total),
    noPercent: percent(no, total),
    isElected: total > 0 && yes * 2 > total,
  };
}
