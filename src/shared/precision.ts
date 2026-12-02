import { MathToolkitError } from "./errors";
import type { PrecisionOptions } from "./validation";

export type RoundingMode = NonNullable<PrecisionOptions["roundingMode"]>;

/**
 * Neumaier's improved Kahan-Babuška compensated summation.
 * Reduces floating-point accumulation errors for large or ill-conditioned datasets.
 */
export function kahanSum(values: readonly number[]): number {
  let sum = 0;
  let compensation = 0;

  for (let i = 0; i < values.length; i++) {
    const value = values[i]!;
    const temp = sum + value;
    if (Math.abs(sum) >= Math.abs(value)) {
      compensation += sum - temp + value;
    } else {
      compensation += value - temp + sum;
    }
    sum = temp;
  }

  const total = sum + compensation;
  if (!Number.isFinite(total)) {
    throw new MathToolkitError(
      "NON_FINITE_RESULT",
      "Summation overflowed finite IEEE-754 number range.",
    );
  }
  return total;
}

/**
 * Rounds a finite number to `precision` decimal places using the specified rounding mode.
 */
export function roundNumber(
  value: number,
  precision?: number,
  mode: RoundingMode = "half-up",
): number {
  if (!Number.isFinite(value)) {
    throw new MathToolkitError(
      "NON_FINITE_RESULT",
      `Cannot round non-finite value: ${String(value)}.`,
    );
  }
  if (precision === undefined) {
    return Object.is(value, -0) ? 0 : value;
  }
  if (!Number.isInteger(precision) || precision < 0 || precision > 15) {
    throw new MathToolkitError(
      "INVALID_INPUT",
      `Precision must be an integer between 0 and 15, received ${String(precision)}.`,
    );
  }

  const factor = 10 ** precision;
  const scaled = value * factor;

  if (!Number.isFinite(scaled)) {
    throw new MathToolkitError(
      "NON_FINITE_RESULT",
      "Value overflowed during rounding.",
    );
  }

  let rounded: number;
  switch (mode) {
    case "floor":
      rounded = Math.floor(scaled) / factor;
      break;
    case "ceil":
      rounded = Math.ceil(scaled) / factor;
      break;
    case "half-even": {
      const floorVal = Math.floor(scaled);
      const diff = scaled - floorVal;
      const eps = 1e-12;
      if (Math.abs(diff - 0.5) < eps) {
        rounded = (floorVal % 2 === 0 ? floorVal : floorVal + 1) / factor;
      } else {
        rounded = Math.round(scaled) / factor;
      }
      break;
    }
    case "half-up":
    default: {
      const sign = scaled < 0 ? -1 : 1;
      rounded = (sign * Math.round(Math.abs(scaled))) / factor;
      break;
    }
  }

  return Object.is(rounded, -0) ? 0 : rounded;
}

/**
 * Applies optional PrecisionOptions to a numeric result.
 */
export function applyPrecision(value: number, options?: PrecisionOptions): number {
  return roundNumber(value, options?.precision, options?.roundingMode);
}

/**
 * Formats a number as a string, optionally fixed to `precision` decimal places.
 */
export function formatNumber(value: number, options?: PrecisionOptions): string {
  const rounded = applyPrecision(value, options);
  if (options?.precision !== undefined) {
    return rounded.toFixed(options.precision);
  }
  return String(rounded);
}

/**
 * Ensures an arithmetic result is finite, throwing NON_FINITE_RESULT otherwise.
 */
export function assertFiniteResult(value: number, context = "calculation"): number {
  if (!Number.isFinite(value)) {
    throw new MathToolkitError(
      "NON_FINITE_RESULT",
      `The ${context} produced a non-finite result (${String(value)}).`,
    );
  }
  return Object.is(value, -0) ? 0 : value;
}

export function safeDivide(numerator: number, denominator: number, context = "division"): number {
  if (denominator === 0) {
    throw new MathToolkitError(
      "DIVISION_BY_ZERO",
      `Division by zero during ${context}.`,
    );
  }
  return assertFiniteResult(numerator / denominator, context);
}
