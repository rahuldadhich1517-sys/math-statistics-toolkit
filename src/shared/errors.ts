/**
 * Standardized error codes across all math-statistics-toolkit utilities.
 */
export type MathToolkitErrorCode =
  | "INVALID_INPUT"
  | "EMPTY_DATASET"
  | "NON_FINITE_NUMBER"
  | "DIVISION_BY_ZERO"
  | "INVALID_PERCENTAGE"
  | "INVALID_RATIO"
  | "ZERO_DENOMINATOR"
  | "UNSAFE_INTEGER"
  | "INVALID_EXPRESSION"
  | "UNSUPPORTED_OPERATOR"
  | "UNKNOWN_FUNCTION"
  | "UNKNOWN_CONSTANT"
  | "MAX_EXPRESSION_LENGTH"
  | "MAX_TOKEN_COUNT"
  | "MAX_NESTING_DEPTH"
  | "INVALID_ANGLE_MODE"
  | "INVALID_STANDARD_DEVIATION"
  | "INSUFFICIENT_SAMPLE_SIZE"
  | "NON_FINITE_RESULT";

/**
 * Custom error class thrown by math-statistics-toolkit utilities for invalid
 * inputs, domain errors, and parser/numerical failures.
 */
export class MathToolkitError extends Error {
  public readonly code: MathToolkitErrorCode;
  public readonly position?: number;
  public readonly details?: Record<string, unknown>;

  constructor(
    code: MathToolkitErrorCode,
    message: string,
    options?: {
      position?: number;
      details?: Record<string, unknown>;
    },
  ) {
    super(message);
    this.name = "MathToolkitError";
    this.code = code;
    if (options?.position !== undefined) {
      this.position = options.position;
    }
    if (options?.details !== undefined) {
      this.details = options.details;
    }
    Object.setPrototypeOf(this, MathToolkitError.prototype);
  }
}

/**
 * Type guard to check whether an unknown thrown value is a MathToolkitError.
 */
export function isMathToolkitError(error: unknown): error is MathToolkitError {
  return error instanceof MathToolkitError;
}
