import {
  assertDataset,
  kahanSum,
  safeDivide,
  applyPrecision,
  type PrecisionOptions,
} from "../shared";
import { calculateMedian } from "./median";
import { calculateMode } from "./mode";

/**
 * Core average summary returned by `calculateAverage`.
 */
export interface AverageResult {
  count: number;
  sum: number;
  mean: number;
  median: number;
  modes: number[];
  min: number;
  max: number;
  range: number;
}

/**
 * Extended summary returned by `getAverageSummary`.
 */
export interface AverageSummary extends AverageResult {
  modeFrequency: number;
  hasMode: boolean;
  isMultimodal: boolean;
}

/**
 * Computes count, sum, mean, median, modes, min, max, and range for a dataset.
 * Does not mutate the input array.
 */
export function calculateAverage(
  data: readonly number[],
  options?: PrecisionOptions,
): AverageResult {
  assertDataset(data, 1, "dataset");

  const count = data.length;
  const rawSum = kahanSum(data);
  const rawMean = safeDivide(rawSum, count, "average calculation");
  const median = calculateMedian(data, options);
  const modeResult = calculateMode(data);

  let min = data[0]!;
  let max = data[0]!;
  for (let i = 1; i < count; i++) {
    const val = data[i]!;
    if (val < min) min = val;
    if (val > max) max = val;
  }

  return {
    count,
    sum: applyPrecision(rawSum, options),
    mean: applyPrecision(rawMean, options),
    median,
    modes: modeResult.modes,
    min: applyPrecision(min, options),
    max: applyPrecision(max, options),
    range: applyPrecision(max - min, options),
  };
}

/**
 * Computes an extended average summary including mode frequency and modality flags.
 */
export function getAverageSummary(
  data: readonly number[],
  options?: PrecisionOptions,
): AverageSummary {
  assertDataset(data, 1, "dataset");
  const base = calculateAverage(data, options);
  const modeResult = calculateMode(data);

  return {
    ...base,
    modeFrequency: modeResult.frequency,
    hasMode: modeResult.hasMode,
    isMultimodal: modeResult.isMultimodal,
  };
}
