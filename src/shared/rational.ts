import { MathToolkitError } from "./errors";

/**
 * Computes the greatest common divisor of two BigInts using Euclidean algorithm.
 */
export function gcdBigInt(a: bigint, b: bigint): bigint {
  let x = a < 0n ? -a : a;
  let y = b < 0n ? -b : b;
  while (y !== 0n) {
    const t = y;
    y = x % y;
    x = t;
  }
  return x;
}

/**
 * Computes the least common multiple of two non-zero BigInts.
 */
export function lcmBigInt(a: bigint, b: bigint): bigint {
  if (a === 0n || b === 0n) {
    return 0n;
  }
  const absA = a < 0n ? -a : a;
  const absB = b < 0n ? -b : b;
  return (absA / gcdBigInt(absA, absB)) * absB;
}

/**
 * Computes the greatest common divisor of two finite integers.
 */
export function gcd(a: number, b: number): number {
  if (!Number.isInteger(a) || !Number.isInteger(b)) {
    throw new MathToolkitError(
      "INVALID_INPUT",
      "gcd requires integer arguments.",
    );
  }
  const result = gcdBigInt(BigInt(a), BigInt(b));
  return bigIntToSafeNumber(result);
}

/**
 * Checks whether a BigInt fits within JavaScript's safe integer range.
 */
export function isSafeIntegerBigInt(value: bigint): boolean {
  return (
    value >= BigInt(Number.MIN_SAFE_INTEGER) &&
    value <= BigInt(Number.MAX_SAFE_INTEGER)
  );
}

/**
 * Converts a BigInt to a JavaScript number, throwing UNSAFE_INTEGER if it
 * exceeds IEEE-754 safe integer bounds.
 */
export function bigIntToSafeNumber(value: bigint): number {
  if (!isSafeIntegerBigInt(value)) {
    throw new MathToolkitError(
      "UNSAFE_INTEGER",
      `Integer ${value.toString()} exceeds JavaScript safe integer bounds.`,
    );
  }
  return Number(value);
}

/**
 * Converts a finite JavaScript number (including decimals and scientific notation)
 * into a reduced exact rational representation `{ numerator, denominator }`.
 */
export function decimalToFraction(value: number): {
  numerator: bigint;
  denominator: bigint;
} {
  if (!Number.isFinite(value)) {
    throw new MathToolkitError(
      "NON_FINITE_NUMBER",
      `Cannot convert non-finite number ${String(value)} to fraction.`,
    );
  }
  if (value === 0) {
    return { numerator: 0n, denominator: 1n };
  }

  const str = value.toString();
  const match = /^([+-]?)(\d+)(?:\.(\d+))?(?:[eE]([+-]?\d+))?$/.exec(str);
  if (!match) {
    throw new MathToolkitError(
      "INVALID_INPUT",
      `Unable to parse number "${str}" into rational form.`,
    );
  }

  const sign = match[1] === "-" ? -1n : 1n;
  const intPart = match[2] ?? "0";
  const fracPart = match[3] ?? "";
  const expPart = match[4] ? Number.parseInt(match[4], 10) : 0;

  const digits = BigInt(intPart + fracPart);
  const netExp = expPart - fracPart.length;

  let numerator: bigint;
  let denominator: bigint;

  if (netExp >= 0) {
    numerator = sign * digits * 10n ** BigInt(netExp);
    denominator = 1n;
  } else {
    numerator = sign * digits;
    denominator = 10n ** BigInt(-netExp);
  }

  const divisor = gcdBigInt(numerator, denominator);
  return {
    numerator: numerator / divisor,
    denominator: denominator / divisor,
  };
}
