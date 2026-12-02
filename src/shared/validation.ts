import { MathToolkitError, type MathToolkitErrorCode } from "./errors";

/**
 * Options controlling optional rounding and output formatting.
 */
export interface PrecisionOptions {
  /** Number of decimal places to round to (0 to 15). Omit for unrounded IEEE-754 output. */
  precision?: number;
  /** Rounding mode when `precision` is specified. Defaults to `"half-up"`. */
  roundingMode?: "half-up" | "half-even" | "floor" | "ceil";
}

/**
 * Result of validating a numeric dataset.
 */
export interface DatasetValidationResult {
  valid: boolean;
  count: number;
  error?: string;
  code?: MathToolkitErrorCode;
}

/**
 * Validates that a value is a finite JavaScript number.
 */
export function assertFiniteNumber(value: unknown, name = "value"): number {
  if (typeof value !== "number") {
    throw new MathToolkitError(
      "INVALID_INPUT",
      `Expected ${name} to be a number, received ${typeof value}.`,
    );
  }
  if (!Number.isFinite(value)) {
    throw new MathToolkitError(
      "NON_FINITE_NUMBER",
      `Expected ${name} to be a finite number, received ${String(value)}.`,
    );
  }
  return value;
}

/**
 * Validates that a value is a strictly positive finite number (`> 0`).
 */
export function assertPositiveNumber(
  value: unknown,
  name = "value",
  code: MathToolkitErrorCode = "INVALID_INPUT",
): number {
  const num = assertFiniteNumber(value, name);
  if (num <= 0) {
    throw new MathToolkitError(
      code,
      `Expected ${name} to be greater than 0, received ${num}.`,
    );
  }
  return num;
}

/**
 * Validates that a value is a non-zero finite number.
 */
export function assertNonZeroNumber(
  value: unknown,
  name = "value",
  code: MathToolkitErrorCode = "ZERO_DENOMINATOR",
): number {
  const num = assertFiniteNumber(value, name);
  if (num === 0) {
    throw new MathToolkitError(code, `Expected ${name} to be non-zero.`);
  }
  return num;
}

/**
 * Validates a numeric dataset without mutating it.
 */
export function validateNumericDataset(
  data: unknown,
  options?: { minLength?: number; name?: string },
): DatasetValidationResult {
  const minLength = options?.minLength ?? 1;
  const name = options?.name ?? "dataset";

  if (!Array.isArray(data)) {
    return {
      valid: false,
      count: 0,
      error: `Expected ${name} to be an array of finite numbers.`,
      code: "INVALID_INPUT",
    };
  }

  if (data.length === 0) {
    return {
      valid: false,
      count: 0,
      error: `Dataset (${name}) cannot be empty.`,
      code: "EMPTY_DATASET",
    };
  }

  if (data.length < minLength) {
    return {
      valid: false,
      count: data.length,
      error: `Dataset (${name}) requires at least ${minLength} observations, received ${data.length}.`,
      code: "INSUFFICIENT_SAMPLE_SIZE",
    };
  }

  for (let i = 0; i < data.length; i++) {
    const item = data[i];
    if (typeof item !== "number") {
      return {
        valid: false,
        count: data.length,
        error: `Invalid element at index ${i}: expected a number, received ${typeof item}.`,
        code: "INVALID_INPUT",
      };
    }
    if (!Number.isFinite(item)) {
      return {
        valid: false,
        count: data.length,
        error: `Invalid element at index ${i}: expected a finite number, received ${String(item)}.`,
        code: "NON_FINITE_NUMBER",
      };
    }
  }

  return {
    valid: true,
    count: data.length,
  };
}

/**
 * Asserts that a dataset is a valid array of finite numbers meeting `minLength`.
 */
export function assertDataset(
  data: readonly number[],
  minLength = 1,
  name = "dataset",
): readonly number[] {
  const result = validateNumericDataset(data, { minLength, name });
  if (!result.valid) {
    throw new MathToolkitError(
      result.code ?? "INVALID_INPUT",
      result.error ?? `Invalid dataset (${name}).`,
    );
  }
  return data;
}
