import {
  assertDataset,
  kahanSum,
  safeDivide,
  applyPrecision,
  type PrecisionOptions,
} from "../shared";

/**
 * Computes the arithmetic mean of a numeric dataset using Neumaier
 * compensated summation to minimize floating-point accumulation error.
 * Does not sort or mutate the input array.
 */
export function calculateMean(
  data: readonly number[],
  options?: PrecisionOptions,
): number {
  assertDataset(data, 1, "dataset");
  const total = kahanSum(data);
  const mean = safeDivide(total, data.length, "mean calculation");
  return applyPrecision(mean, options);
}
