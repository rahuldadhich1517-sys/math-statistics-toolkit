export {
  MathToolkitError,
  isMathToolkitError,
  type MathToolkitErrorCode,
} from "./errors";
export {
  assertFiniteNumber,
  assertPositiveNumber,
  assertNonZeroNumber,
  validateNumericDataset,
  assertDataset,
  type PrecisionOptions,
  type DatasetValidationResult,
} from "./validation";
export {
  kahanSum,
  roundNumber,
  applyPrecision,
  formatNumber,
  assertFiniteResult,
  safeDivide,
  type RoundingMode,
} from "./precision";
export {
  gcdBigInt,
  lcmBigInt,
  gcd,
  isSafeIntegerBigInt,
  bigIntToSafeNumber,
  decimalToFraction,
} from "./rational";
