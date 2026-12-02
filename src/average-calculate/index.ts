import {
  validateNumericDataset,
  type DatasetValidationResult,
  type PrecisionOptions,
} from "../shared";

export { calculateMean } from "./mean";
export { calculateMedian } from "./median";
export { calculateMode, type ModeResult } from "./mode";
export {
  calculateAverage,
  getAverageSummary,
  type AverageResult,
  type AverageSummary,
} from "./summary";

/**
 * Validates that an input is a non-empty array of finite numbers.
 */
export function validateDataset(
  data: unknown,
  options?: { minLength?: number; name?: string },
): DatasetValidationResult {
  return validateNumericDataset(data, options);
}

export type { PrecisionOptions, DatasetValidationResult };
