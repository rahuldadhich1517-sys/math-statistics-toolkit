import { assertDataset } from "../shared";

/**
 * Structured result for mode calculation.
 */
export interface ModeResult {
  /** Array of modal values sorted ascending. Empty when no value repeats. */
  modes: number[];
  /** Highest frequency observed in the dataset. */
  frequency: number;
  /** True if at least one value repeats (`frequency > 1`). */
  hasMode: boolean;
  /** True if more than one value shares the highest frequency. */
  isMultimodal: boolean;
}

/**
 * Computes the mode(s) of a numeric dataset based on value frequencies.
 * When no value repeats (all frequencies equal 1), `modes` is `[]` and `hasMode` is `false`.
 * When multiple values tie for highest frequency (> 1), all tied values are returned.
 */
export function calculateMode(data: readonly number[]): ModeResult {
  assertDataset(data, 1, "dataset");

  const frequencies = new Map<number, number>();
  let maxFrequency = 0;

  for (let i = 0; i < data.length; i++) {
    const raw = data[i]!;
    // Normalize -0 to 0 so -0 and +0 are counted as the same numeric value.
    const value = Object.is(raw, -0) ? 0 : raw;
    const count = (frequencies.get(value) ?? 0) + 1;
    frequencies.set(value, count);
    if (count > maxFrequency) {
      maxFrequency = count;
    }
  }

  if (maxFrequency <= 1) {
    return {
      modes: [],
      frequency: maxFrequency,
      hasMode: false,
      isMultimodal: false,
    };
  }

  const modes: number[] = [];
  for (const [value, count] of frequencies.entries()) {
    if (count === maxFrequency) {
      modes.push(value);
    }
  }
  modes.sort((a, b) => a - b);

  return {
    modes,
    frequency: maxFrequency,
    hasMode: true,
    isMultimodal: modes.length > 1,
  };
}
