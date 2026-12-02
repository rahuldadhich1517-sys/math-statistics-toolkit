import {
  assertDataset,
  applyPrecision,
  type PrecisionOptions,
} from "../shared";

/**
 * Computes the median of a numeric dataset without mutating the input array.
 * Handles both odd and even observation counts, decimals, and duplicates.
 */
export function calculateMedian(
  data: readonly number[],
  options?: PrecisionOptions,
): number {
  assertDataset(data, 1, "dataset");
  const sorted = [...data].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);

  const median =
    sorted.length % 2 === 1
      ? sorted[mid]!
      : (sorted[mid - 1]! + sorted[mid]!) / 2;

  return applyPrecision(median, options);
}
