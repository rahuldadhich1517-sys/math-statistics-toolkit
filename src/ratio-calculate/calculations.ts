import {
  MathToolkitError,
  assertFiniteNumber,
  assertFiniteResult,
  safeDivide,
  applyPrecision,
  gcdBigInt,
  lcmBigInt,
  bigIntToSafeNumber,
  decimalToFraction,
  kahanSum,
  type PrecisionOptions,
} from "../shared";

export type RatioInput = readonly number[] | string;

export interface ParseRatioOptions {
  /** Delimiter separating ratio terms. Defaults to `":"`. */
  delimiter?: string;
}

export type ScaleRatioOptions =
  | number
  | ({
      multiplier?: number;
      targetFirst?: number;
      targetTotal?: number;
    } & PrecisionOptions);

export interface ProportionResult {
  missingPosition: "a" | "b" | "c" | "d";
  value: number;
  left: [number, number];
  right: [number, number];
  simplified: number[];
}

export interface RatioComparisonResult {
  equivalent: boolean;
  simplifiedA: number[];
  simplifiedB: number[];
}

export interface RatioSummary {
  original: number[];
  simplified: number[];
  termsCount: number;
  sum: number;
  percentages: number[] | null;
  unitRatio: number[] | null;
}

function normalizeNumericRatio(input: RatioInput, parseOptions?: ParseRatioOptions): number[] {
  const terms =
    typeof input === "string"
      ? parseRatio(input, parseOptions)
      : validateArrayRatio(input);
  return terms;
}

function validateArrayRatio(input: readonly number[]): number[] {
  if (!Array.isArray(input)) {
    throw new MathToolkitError(
      "INVALID_RATIO",
      "Ratio must be an array of finite numbers or a delimited string.",
    );
  }
  if (input.length < 2) {
    throw new MathToolkitError(
      "INVALID_RATIO",
      `Ratio must contain at least 2 terms, received ${input.length}.`,
    );
  }
  const result: number[] = [];
  let hasNonZero = false;
  for (let i = 0; i < input.length; i++) {
    const val = assertFiniteNumber(input[i], `ratio term at index ${i}`);
    if (val !== 0) {
      hasNonZero = true;
    }
    result.push(Object.is(val, -0) ? 0 : val);
  }
  if (!hasNonZero) {
    throw new MathToolkitError(
      "INVALID_RATIO",
      "Ratio cannot have all terms equal to zero.",
    );
  }
  return result;
}

/**
 * Parses a ratio string such as `"12:18"`, `"1:2:3"`, or `"1.5 : 2.5"` into
 * a validated array of finite numbers.
 */
export function parseRatio(
  input: string,
  options?: ParseRatioOptions,
): number[] {
  if (typeof input !== "string") {
    throw new MathToolkitError(
      "INVALID_RATIO",
      `Expected ratio string, received ${typeof input}.`,
    );
  }
  const delimiter = options?.delimiter ?? ":";
  if (delimiter.length === 0) {
    throw new MathToolkitError(
      "INVALID_INPUT",
      "Ratio delimiter cannot be empty.",
    );
  }

  const trimmed = input.trim();
  if (trimmed.length === 0) {
    throw new MathToolkitError("INVALID_RATIO", "Ratio string cannot be empty.");
  }

  const parts = trimmed.split(delimiter);
  if (parts.length < 2) {
    throw new MathToolkitError(
      "INVALID_RATIO",
      `Ratio string "${input}" must contain at least 2 terms separated by "${delimiter}".`,
    );
  }

  const parsed: number[] = [];
  for (let i = 0; i < parts.length; i++) {
    const part = parts[i]!.trim();
    if (part.length === 0) {
      throw new MathToolkitError(
        "INVALID_RATIO",
        `Empty term in ratio "${input}" at position ${i}.`,
      );
    }
    const num = Number(part);
    if (!Number.isFinite(num)) {
      throw new MathToolkitError(
        "INVALID_RATIO",
        `Invalid numeric term "${part}" in ratio "${input}".`,
      );
    }
    parsed.push(Object.is(num, -0) ? 0 : num);
  }

  return validateArrayRatio(parsed);
}

/**
 * Returns `true` if the input represents a valid ratio (at least 2 finite numbers,
 * not all zero), `false` otherwise.
 */
export function isValidRatio(
  input: unknown,
  options?: ParseRatioOptions,
): boolean {
  try {
    if (typeof input === "string") {
      parseRatio(input, options);
      return true;
    }
    if (Array.isArray(input)) {
      validateArrayRatio(input as readonly number[]);
      return true;
    }
    return false;
  } catch {
    return false;
  }
}

/**
 * Simplifies an integer or decimal ratio (2 or more terms) using exact BigInt
 * rational arithmetic and GCD reduction.
 *
 * Canonical sign normalization: the first non-zero term is normalized to be
 * positive (e.g. `[-4, -6]` -> `[2, 3]`, `[-4, 6]` -> `[2, -3]`).
 */
export function simplifyRatio(
  input: RatioInput,
  options?: ParseRatioOptions,
): number[] {
  const terms = normalizeNumericRatio(input, options);

  // Convert each term into an exact BigInt fraction.
  const fractions = terms.map((t) => decimalToFraction(t));

  // Find LCM of all denominators so every term becomes an exact BigInt integer.
  let commonDenom = 1n;
  for (const frac of fractions) {
    commonDenom = lcmBigInt(commonDenom, frac.denominator);
  }

  const scaledInts = fractions.map(
    (frac) => frac.numerator * (commonDenom / frac.denominator),
  );

  // Compute GCD across all scaled integers.
  let overallGcd = 0n;
  for (const val of scaledInts) {
    overallGcd = gcdBigInt(overallGcd, val);
  }

  // Determine sign normalization from the first non-zero term.
  let sign = 1n;
  for (const val of scaledInts) {
    if (val !== 0n) {
      if (val < 0n) {
        sign = -1n;
      }
      break;
    }
  }

  const divisor = overallGcd * sign;
  return scaledInts.map((val) => {
    const reduced = val / divisor;
    const num = bigIntToSafeNumber(reduced);
    return Object.is(num, -0) ? 0 : num;
  });
}

/**
 * Scales a ratio by a multiplier, to a target first term, or to a target total.
 */
export function scaleRatio(
  input: RatioInput,
  scale: ScaleRatioOptions,
  parseOptions?: ParseRatioOptions,
): number[] {
  const terms = normalizeNumericRatio(input, parseOptions);

  let factor: number;
  let precisionOpts: PrecisionOptions | undefined;

  if (typeof scale === "number") {
    factor = assertFiniteNumber(scale, "scale multiplier");
  } else if (typeof scale === "object" && scale !== null) {
    precisionOpts = scale;
    if (scale.multiplier !== undefined) {
      factor = assertFiniteNumber(scale.multiplier, "multiplier");
    } else if (scale.targetFirst !== undefined) {
      const targetFirst = assertFiniteNumber(scale.targetFirst, "targetFirst");
      const first = terms[0]!;
      if (first === 0) {
        throw new MathToolkitError(
          "ZERO_DENOMINATOR",
          "Cannot scale to targetFirst when the first ratio term is 0.",
        );
      }
      factor = safeDivide(targetFirst, first, "scaleRatio targetFirst");
    } else if (scale.targetTotal !== undefined) {
      const targetTotal = assertFiniteNumber(scale.targetTotal, "targetTotal");
      const currentTotal = kahanSum(terms);
      if (currentTotal === 0) {
        throw new MathToolkitError(
          "ZERO_DENOMINATOR",
          "Cannot scale to targetTotal when the sum of ratio terms is 0.",
        );
      }
      factor = safeDivide(targetTotal, currentTotal, "scaleRatio targetTotal");
    } else {
      throw new MathToolkitError(
        "INVALID_INPUT",
        "scaleRatio options must specify multiplier, targetFirst, or targetTotal.",
      );
    }
  } else {
    throw new MathToolkitError(
      "INVALID_INPUT",
      "scaleRatio requires a numeric multiplier or options object.",
    );
  }

  return terms.map((term) =>
    applyPrecision(
      assertFiniteResult(term * factor, "ratio scaling"),
      precisionOpts,
    ),
  );
}

/**
 * Solves a 4-term proportion `a : b = c : d` where exactly one term is `null` or `undefined`.
 */
export function solveProportion(
  a: number | null | undefined,
  b: number | null | undefined,
  c: number | null | undefined,
  d: number | null | undefined,
  options?: PrecisionOptions,
): ProportionResult {
  const entries: Array<{ key: "a" | "b" | "c" | "d"; val: number | null | undefined }> = [
    { key: "a", val: a },
    { key: "b", val: b },
    { key: "c", val: c },
    { key: "d", val: d },
  ];

  const missing = entries.filter((e) => e.val === null || e.val === undefined);
  if (missing.length !== 1) {
    throw new MathToolkitError(
      "INVALID_INPUT",
      `solveProportion requires exactly 1 missing (null/undefined) term, received ${missing.length}.`,
    );
  }

  const missingPos = missing[0]!.key;
  let solved: number;
  let valA: number;
  let valB: number;
  let valC: number;
  let valD: number;

  switch (missingPos) {
    case "a": {
      valB = assertFiniteNumber(b, "b");
      valC = assertFiniteNumber(c, "c");
      valD = assertFiniteNumber(d, "d");
      if (valD === 0) {
        throw new MathToolkitError("ZERO_DENOMINATOR", "Cannot solve for 'a' when 'd' is 0.");
      }
      solved = safeDivide(assertFiniteResult(valB * valC, "cross-multiplication"), valD, "proportion");
      valA = solved;
      break;
    }
    case "b": {
      valA = assertFiniteNumber(a, "a");
      valC = assertFiniteNumber(c, "c");
      valD = assertFiniteNumber(d, "d");
      if (valC === 0) {
        throw new MathToolkitError("ZERO_DENOMINATOR", "Cannot solve for 'b' when 'c' is 0.");
      }
      solved = safeDivide(assertFiniteResult(valA * valD, "cross-multiplication"), valC, "proportion");
      valB = solved;
      break;
    }
    case "c": {
      valA = assertFiniteNumber(a, "a");
      valB = assertFiniteNumber(b, "b");
      valD = assertFiniteNumber(d, "d");
      if (valB === 0) {
        throw new MathToolkitError("ZERO_DENOMINATOR", "Cannot solve for 'c' when 'b' is 0.");
      }
      solved = safeDivide(assertFiniteResult(valA * valD, "cross-multiplication"), valB, "proportion");
      valC = solved;
      break;
    }
    case "d": {
      valA = assertFiniteNumber(a, "a");
      valB = assertFiniteNumber(b, "b");
      valC = assertFiniteNumber(c, "c");
      if (valA === 0) {
        throw new MathToolkitError("ZERO_DENOMINATOR", "Cannot solve for 'd' when 'a' is 0.");
      }
      solved = safeDivide(assertFiniteResult(valB * valC, "cross-multiplication"), valA, "proportion");
      valD = solved;
      break;
    }
  }

  const roundedSolved = applyPrecision(solved, options);
  return {
    missingPosition: missingPos,
    value: roundedSolved,
    left: [applyPrecision(valA, options), applyPrecision(valB, options)],
    right: [applyPrecision(valC, options), applyPrecision(valD, options)],
    simplified: simplifyRatio([valA, valB]),
  };
}

/**
 * Compares two ratios for mathematical equivalence using exact rational simplification.
 */
export function compareRatios(
  ratioA: RatioInput,
  ratioB: RatioInput,
  options?: ParseRatioOptions,
): RatioComparisonResult {
  const simplifiedA = simplifyRatio(ratioA, options);
  const simplifiedB = simplifyRatio(ratioB, options);

  const equivalent =
    simplifiedA.length === simplifiedB.length &&
    simplifiedA.every((val, idx) => val === simplifiedB[idx]);

  return {
    equivalent,
    simplifiedA,
    simplifiedB,
  };
}

/**
 * Returns a structured summary of a ratio including simplified terms, sum,
 * percentage shares (when sum != 0), and unit ratio (when first term != 0).
 */
export function getRatioSummary(
  input: RatioInput,
  options?: ParseRatioOptions & PrecisionOptions,
): RatioSummary {
  const original = normalizeNumericRatio(input, options);
  const simplified = simplifyRatio(original);
  const sum = kahanSum(original);

  const percentages =
    sum !== 0
      ? original.map((term) => applyPrecision((term / sum) * 100, options))
      : null;

  const first = original[0]!;
  const unitRatio =
    first !== 0
      ? original.map((term) => applyPrecision(term / first, options))
      : null;

  return {
    original,
    simplified,
    termsCount: original.length,
    sum: applyPrecision(sum, options),
    percentages,
    unitRatio,
  };
}
