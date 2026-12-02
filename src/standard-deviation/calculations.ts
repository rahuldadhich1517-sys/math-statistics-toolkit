import {
  MathToolkitError,
  assertDataset,
  kahanSum,
  assertFiniteResult,
  applyPrecision,
  type PrecisionOptions,
} from "../shared";

export type VarianceType = "population" | "sample";

export interface StandardDeviationOptions extends PrecisionOptions {
  /** `"population"` divides by N (default); `"sample"` divides by N - 1. */
  type?: VarianceType;
}

export interface StandardDeviationResult {
  mean: number;
  variance: number;
  standardDeviation: number;
  type: VarianceType;
  count: number;
}

export interface StandardDeviationSummary extends StandardDeviationResult {
  sum: number;
  min: number;
  max: number;
  range: number;
}

function validateVarianceType(type: unknown): VarianceType {
  if (type === undefined) {
    return "population";
  }
  if (type !== "population" && type !== "sample") {
    throw new MathToolkitError(
      "INVALID_INPUT",
      `Invalid variance type "${String(type)}". Expected "population" or "sample".`,
    );
  }
  return type;
}

/**
 * Welford's single-pass online algorithm for mean and sum of squared deviations (M2).
 * Avoids catastrophic cancellation on datasets with large means and small variance.
 */
function welfordStats(data: readonly number[]): {
  count: number;
  mean: number;
  m2: number;
  min: number;
  max: number;
} {
  let count = 0;
  let mean = 0;
  let m2 = 0;
  let min = data[0]!;
  let max = data[0]!;

  for (let i = 0; i < data.length; i++) {
    const x = data[i]!;
    count++;
    const delta = x - mean;
    mean += delta / count;
    const delta2 = x - mean;
    m2 += delta * delta2;

    if (x < min) min = x;
    if (x > max) max = x;
  }

  return {
    count,
    mean: assertFiniteResult(mean, "mean"),
    m2: assertFiniteResult(m2, "sum of squared deviations"),
    min,
    max,
  };
}

/**
 * Computes population or sample variance using Welford's numerically stable algorithm.
 * - `"population"` (default): divides by N (requires >= 1 observation).
 * - `"sample"`: divides by N - 1 (requires >= 2 observations).
 */
export function calculateVariance(
  data: readonly number[],
  options?: StandardDeviationOptions,
): number {
  const type = validateVarianceType(options?.type);
  const minLength = type === "sample" ? 2 : 1;
  assertDataset(data, minLength, "dataset");

  const { count, m2 } = welfordStats(data);
  const divisor = type === "sample" ? count - 1 : count;
  const variance = assertFiniteResult(m2 / divisor, "variance");

  return applyPrecision(variance, options);
}

/**
 * Computes population variance (divides by N).
 */
export function calculatePopulationVariance(
  data: readonly number[],
  options?: PrecisionOptions,
): number {
  return calculateVariance(data, { ...options, type: "population" });
}

/**
 * Computes sample variance using Bessel's correction (divides by N - 1).
 */
export function calculateSampleVariance(
  data: readonly number[],
  options?: PrecisionOptions,
): number {
  return calculateVariance(data, { ...options, type: "sample" });
}

/**
 * Computes mean, variance, and standard deviation for a population or sample dataset.
 */
export function calculateStandardDeviation(
  data: readonly number[],
  options?: StandardDeviationOptions,
): StandardDeviationResult {
  const type = validateVarianceType(options?.type);
  const minLength = type === "sample" ? 2 : 1;
  assertDataset(data, minLength, "dataset");

  const { count, mean, m2 } = welfordStats(data);
  const divisor = type === "sample" ? count - 1 : count;
  const rawVariance = assertFiniteResult(m2 / divisor, "variance");
  const rawStdDev = assertFiniteResult(Math.sqrt(rawVariance), "standard deviation");

  return {
    mean: applyPrecision(mean, options),
    variance: applyPrecision(rawVariance, options),
    standardDeviation: applyPrecision(rawStdDev, options),
    type,
    count,
  };
}

/**
 * Computes the population standard deviation as a single number.
 */
export function calculatePopulationStandardDeviation(
  data: readonly number[],
  options?: PrecisionOptions,
): number {
  return calculateStandardDeviation(data, { ...options, type: "population" })
    .standardDeviation;
}

/**
 * Computes the sample standard deviation as a single number.
 */
export function calculateSampleStandardDeviation(
  data: readonly number[],
  options?: PrecisionOptions,
): number {
  return calculateStandardDeviation(data, { ...options, type: "sample" })
    .standardDeviation;
}

/**
 * Computes a complete statistical dispersion summary including count, sum,
 * mean, variance, standard deviation, min, max, range, and calculation type.
 */
export function getStandardDeviationSummary(
  data: readonly number[],
  options?: StandardDeviationOptions,
): StandardDeviationSummary {
  const type = validateVarianceType(options?.type);
  const minLength = type === "sample" ? 2 : 1;
  assertDataset(data, minLength, "dataset");

  const { count, mean, m2, min, max } = welfordStats(data);
  const sum = kahanSum(data);
  const divisor = type === "sample" ? count - 1 : count;
  const rawVariance = assertFiniteResult(m2 / divisor, "variance");
  const rawStdDev = assertFiniteResult(Math.sqrt(rawVariance), "standard deviation");

  return {
    count,
    sum: applyPrecision(sum, options),
    mean: applyPrecision(mean, options),
    variance: applyPrecision(rawVariance, options),
    standardDeviation: applyPrecision(rawStdDev, options),
    min: applyPrecision(min, options),
    max: applyPrecision(max, options),
    range: applyPrecision(max - min, options),
    type,
  };
}
