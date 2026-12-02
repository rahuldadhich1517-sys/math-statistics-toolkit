import {
  MathToolkitError,
  assertFiniteNumber,
  assertNonZeroNumber,
  assertFiniteResult,
  safeDivide,
  applyPrecision,
  type PrecisionOptions,
} from "../shared";

export type ReversePercentageMode = "part" | "increase" | "decrease";

export interface ReversePercentageOptions extends PrecisionOptions {
  /**
   * Interpretation of `percentage`:
   * - `"part"` (default): `resultingValue` is `percentage%` of the original value (`resultingValue / (percentage / 100)`).
   * - `"increase"`: `resultingValue` is the original value after a `+percentage%` increase (`resultingValue / (1 + percentage / 100)`).
   * - `"decrease"`: `resultingValue` is the original value after a `-percentage%` discount/decrease (`resultingValue / (1 - percentage / 100)`).
   */
  mode?: ReversePercentageMode;
}

export interface PercentageSummary {
  oldValue: number;
  newValue: number;
  absoluteChange: number;
  percentageChange: number;
  percentageDifference: number | null;
  percentagePoints: number;
  direction: "increase" | "decrease" | "no-change";
}

/**
 * Calculates what percentage `part` is of `whole`: `(part / whole) * 100`.
 * Throws `ZERO_DENOMINATOR` when `whole === 0`.
 */
export function calculatePercentage(
  part: number,
  whole: number,
  options?: PrecisionOptions,
): number {
  const p = assertFiniteNumber(part, "part");
  const w = assertNonZeroNumber(whole, "whole", "ZERO_DENOMINATOR");
  const result = assertFiniteResult((p / w) * 100, "percentage calculation");
  return applyPrecision(result, options);
}

/**
 * Calculates `percentage%` of `total`: `(percentage / 100) * total`.
 */
export function percentageOf(
  percentage: number,
  total: number,
  options?: PrecisionOptions,
): number {
  const pct = assertFiniteNumber(percentage, "percentage");
  const tot = assertFiniteNumber(total, "total");
  const result = assertFiniteResult((pct / 100) * tot, "percentageOf calculation");
  return applyPrecision(result, options);
}

/**
 * Calculates percentage change from `oldValue` to `newValue`:
 * `((newValue - oldValue) / |oldValue|) * 100`.
 * Throws `ZERO_DENOMINATOR` when `oldValue === 0`.
 */
export function calculatePercentageChange(
  oldValue: number,
  newValue: number,
  options?: PrecisionOptions,
): number {
  const oldVal = assertNonZeroNumber(oldValue, "oldValue", "ZERO_DENOMINATOR");
  const newVal = assertFiniteNumber(newValue, "newValue");
  const result = assertFiniteResult(
    ((newVal - oldVal) / Math.abs(oldVal)) * 100,
    "percentage change calculation",
  );
  return applyPrecision(result, options);
}

/**
 * Calculates symmetric percentage difference between two values using the
 * average of their absolute values as the denominator:
 * `(|valueA - valueB| / ((|valueA| + |valueB|) / 2)) * 100`.
 * Throws `ZERO_DENOMINATOR` when both values are 0.
 */
export function calculatePercentageDifference(
  valueA: number,
  valueB: number,
  options?: PrecisionOptions,
): number {
  const a = assertFiniteNumber(valueA, "valueA");
  const b = assertFiniteNumber(valueB, "valueB");
  const avgAbs = (Math.abs(a) + Math.abs(b)) / 2;
  if (avgAbs === 0) {
    throw new MathToolkitError(
      "ZERO_DENOMINATOR",
      "Percentage difference is undefined when both values are 0 (average is zero).",
    );
  }
  const result = assertFiniteResult(
    (Math.abs(a - b) / avgAbs) * 100,
    "percentage difference calculation",
  );
  return applyPrecision(result, options);
}

/**
 * Finds the original value from a resulting value and a known percentage.
 * - `mode: "part"` (default): `resultingValue` is `percentage%` of original -> `resultingValue / (percentage / 100)`
 * - `mode: "increase"`: `resultingValue` is original increased by `percentage%` -> `resultingValue / (1 + percentage / 100)`
 * - `mode: "decrease"`: `resultingValue` is original decreased by `percentage%` -> `resultingValue / (1 - percentage / 100)`
 */
export function reversePercentage(
  resultingValue: number,
  percentage: number,
  options?: ReversePercentageOptions,
): number {
  const val = assertFiniteNumber(resultingValue, "resultingValue");
  const pct = assertFiniteNumber(percentage, "percentage");
  const mode = options?.mode ?? "part";

  let factor: number;
  switch (mode) {
    case "increase":
      factor = 1 + pct / 100;
      break;
    case "decrease":
      factor = 1 - pct / 100;
      break;
    case "part":
    default:
      factor = pct / 100;
      break;
  }

  if (factor === 0) {
    throw new MathToolkitError(
      "ZERO_DENOMINATOR",
      `Reverse percentage (${mode} mode) is undefined for percentage ${pct}% because the divisor is zero.`,
    );
  }

  const result = safeDivide(val, factor, "reverse percentage calculation");
  return applyPrecision(result, options);
}

/**
 * Calculates the final value after increasing `baseValue` by `percentage%`:
 * `baseValue + (baseValue * percentage) / 100`.
 */
export function calculatePercentageIncrease(
  baseValue: number,
  percentage: number,
  options?: PrecisionOptions,
): number {
  const base = assertFiniteNumber(baseValue, "baseValue");
  const pct = assertFiniteNumber(percentage, "percentage");
  const result = assertFiniteResult(
    base + (base * pct) / 100,
    "percentage increase calculation",
  );
  return applyPrecision(result, options);
}

/**
 * Calculates the final value after decreasing (discounting) `baseValue` by `percentage%`:
 * `baseValue - (baseValue * percentage) / 100`.
 */
export function calculatePercentageDecrease(
  baseValue: number,
  percentage: number,
  options?: PrecisionOptions,
): number {
  const base = assertFiniteNumber(baseValue, "baseValue");
  const pct = assertFiniteNumber(percentage, "percentage");
  const result = assertFiniteResult(
    base - (base * pct) / 100,
    "percentage decrease calculation",
  );
  return applyPrecision(result, options);
}

/**
 * Returns a comprehensive percentage comparison summary between `oldValue` and `newValue`.
 * Note: `percentagePoints` is the arithmetic difference `newValue - oldValue` (useful when inputs are themselves percentages).
 */
export function getPercentageSummary(
  oldValue: number,
  newValue: number,
  options?: PrecisionOptions,
): PercentageSummary {
  const oldVal = assertNonZeroNumber(oldValue, "oldValue", "ZERO_DENOMINATOR");
  const newVal = assertFiniteNumber(newValue, "newValue");
  const absoluteChange = assertFiniteResult(
    newVal - oldVal,
    "absolute change",
  );
  const percentageChange = calculatePercentageChange(oldVal, newVal, options);

  let percentageDifference: number | null = null;
  const avgAbs = (Math.abs(oldVal) + Math.abs(newVal)) / 2;
  if (avgAbs !== 0) {
    percentageDifference = calculatePercentageDifference(oldVal, newVal, options);
  }

  const direction: PercentageSummary["direction"] =
    absoluteChange > 0
      ? "increase"
      : absoluteChange < 0
        ? "decrease"
        : "no-change";

  return {
    oldValue: applyPrecision(oldVal, options),
    newValue: applyPrecision(newVal, options),
    absoluteChange: applyPrecision(absoluteChange, options),
    percentageChange,
    percentageDifference,
    percentagePoints: applyPrecision(absoluteChange, options),
    direction,
  };
}
