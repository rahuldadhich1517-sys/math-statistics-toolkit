import {
  MathToolkitError,
  assertFiniteNumber,
  assertPositiveNumber,
  assertDataset,
  assertFiniteResult,
  safeDivide,
  applyPrecision,
  type PrecisionOptions,
} from "../shared";
import { calculateStandardDeviation, type VarianceType } from "../standard-deviation";

export type ZScoreTail = "left" | "right" | "two-sided";

export interface ZScoreProbabilityOptions extends PrecisionOptions {
  /** Tail selection for p-value calculation. Defaults to `"two-sided"`. */
  tail?: ZScoreTail;
}

export interface ZScoreProbabilityResult {
  zScore: number;
  leftTail: number;
  rightTail: number;
  twoSided: number;
  tail: ZScoreTail;
  pValue: number;
}

export interface ZScoreSummary extends ZScoreProbabilityResult {
  observation: number;
  mean: number;
  standardDeviation: number;
}

export interface ZScoreBatchOptions extends PrecisionOptions {
  /**
   * Optional explicit derivation mode when `mean` and `standardDeviation` are not
   * supplied by the caller. Disabled by default so standard deviation is never
   * computed implicitly unless explicitly requested.
   */
  deriveFromDataset?: VarianceType;
}

const SQRT2_INV = Math.SQRT1_2; // 1 / sqrt(2)

/* eslint-disable no-loss-of-precision */
/**
 * Complementary error function erfc(x) for x >= 0 using Cody's rational
 * Chebyshev approximation (ACM Algorithm 715).
 * Provides near-full IEEE-754 double precision (~15 significant digits) and
 * avoids catastrophic cancellation in extreme normal distribution tails.
 */
function erfcNonNegative(x: number): number {
  if (x === 0) return 1;
  if (x > 27) return 0; // Underflows IEEE-754 double (< 2^-1074)

  if (x < 0.46875) {
    // Compute 1 - erf(x)
    const a = [
      3.1611237438705656,
      1.13864154151050156e2,
      3.77485237685302021e2,
      3.20937758913846947e3,
      1.85777706184603153e-1,
    ];
    const b = [
      2.36012909523441209e1,
      2.44024637934444173e2,
      1.28261652607737228e3,
      2.84423683343917062e3,
    ];
    const x2 = x * x;
    let xnum = a[4]! * x2;
    let xden = x2;
    for (let i = 0; i < 3; i++) {
      xnum = (xnum + a[i]!) * x2;
      xden = (xden + b[i]!) * x2;
    }
    const erf = (x * (xnum + a[3]!)) / (xden + b[3]!);
    return 1 - erf;
  }

  if (x <= 4.0) {
    const c = [
      5.64188496988670089e-1,
      8.88314979438837594,
      6.61191906371416295e1,
      2.98635138197400131e2,
      8.8195222124176909e2,
      1.71204761263407058e3,
      2.05107837782607147e3,
      1.23033935479799725e3,
      2.15311535474403846e-8,
    ];
    const d = [
      1.57449261107098347e1,
      1.17693950891312499e2,
      5.37181101862009858e2,
      1.62138957456669019e3,
      3.29079923573345963e3,
      4.36261909014324716e3,
      3.43936767414372164e3,
      1.23033935480374942e3,
    ];
    let xnum = c[8]! * x;
    let xden = x;
    for (let i = 0; i < 7; i++) {
      xnum = (xnum + c[i]!) * x;
      xden = (xden + d[i]!) * x;
    }
    const ratio = (xnum + c[7]!) / (xden + d[7]!);
    const xsq = Math.trunc(x * 16) / 16;
    const del = (x - xsq) * (x + xsq);
    return Math.exp(-xsq * xsq) * Math.exp(-del) * ratio;
  }

  // x > 4.0
  const p = [
    3.05326634961232344e-1,
    3.60344899949804439e-1,
    1.25781726111229246e-1,
    1.60837851487422766e-2,
    6.58749161529837803e-4,
    1.63153871373020978e-2,
  ];
  const q = [
    2.56852019228982231,
    1.87295284992346047,
    5.27905102951428412e-1,
    6.05183413124413191e-2,
    2.33520497626869185e-3,
  ];
  const x2 = 1 / (x * x);
  let xnum = p[5]! * x2;
  let xden = x2;
  for (let i = 0; i < 4; i++) {
    xnum = (xnum + p[i]!) * x2;
    xden = (xden + q[i]!) * x2;
  }
  const corr = (x2 * (xnum + p[4]!)) / (xden + q[4]!);
  const ratio = (1 / Math.sqrt(Math.PI) - corr) / x;
  const xsq = Math.trunc(x * 16) / 16;
  const del = (x - xsq) * (x + xsq);
  return Math.exp(-xsq * xsq) * Math.exp(-del) * ratio;
}
/* eslint-enable no-loss-of-precision */

function validateTail(tail: unknown): ZScoreTail {
  if (tail === undefined) {
    return "two-sided";
  }
  if (tail !== "left" && tail !== "right" && tail !== "two-sided") {
    throw new MathToolkitError(
      "INVALID_INPUT",
      `Invalid tail "${String(tail)}". Expected "left", "right", or "two-sided".`,
    );
  }
  return tail;
}

/**
 * Standard normal cumulative distribution function Phi(z) = P(Z <= z).
 * Assumes a standard normal distribution N(0, 1).
 */
export function standardNormalCdf(z: number, options?: PrecisionOptions): number {
  const zVal = assertFiniteNumber(z, "z-score");
  let cdf: number;
  if (zVal >= 0) {
    cdf = 1 - 0.5 * erfcNonNegative(zVal * SQRT2_INV);
  } else {
    cdf = 0.5 * erfcNonNegative(-zVal * SQRT2_INV);
  }
  return applyPrecision(cdf, options);
}

/**
 * Standard normal survival function (upper tail) S(z) = P(Z >= z) = 1 - Phi(z).
 * Computed directly via erfc for numerical stability on extreme positive Z-scores.
 */
export function standardNormalSurvival(
  z: number,
  options?: PrecisionOptions,
): number {
  const zVal = assertFiniteNumber(z, "z-score");
  let survival: number;
  if (zVal >= 0) {
    survival = 0.5 * erfcNonNegative(zVal * SQRT2_INV);
  } else {
    survival = 1 - 0.5 * erfcNonNegative(-zVal * SQRT2_INV);
  }
  return applyPrecision(survival, options);
}

/**
 * Calculates the Z-score: `z = (observation - mean) / standardDeviation`.
 * Requires `standardDeviation > 0`.
 */
export function calculateZScore(
  observation: number,
  mean: number,
  standardDeviation: number,
  options?: PrecisionOptions,
): number {
  const x = assertFiniteNumber(observation, "observation");
  const mu = assertFiniteNumber(mean, "mean");
  const sigma = assertPositiveNumber(
    standardDeviation,
    "standardDeviation",
    "INVALID_STANDARD_DEVIATION",
  );
  const z = safeDivide(
    assertFiniteResult(x - mu, "z-score numerator"),
    sigma,
    "z-score calculation",
  );
  return applyPrecision(z, options);
}

/**
 * Calculates Z-scores for an array of observations using caller-supplied `mean`
 * and `standardDeviation`, or an explicit `deriveFromDataset` option.
 */
export function calculateZScores(
  observations: readonly number[],
  mean?: number,
  standardDeviation?: number,
  options?: ZScoreBatchOptions,
): number[] {
  assertDataset(observations, 1, "observations");

  let mu: number;
  let sigma: number;

  if (mean !== undefined && standardDeviation !== undefined) {
    mu = assertFiniteNumber(mean, "mean");
    sigma = assertPositiveNumber(
      standardDeviation,
      "standardDeviation",
      "INVALID_STANDARD_DEVIATION",
    );
  } else if (options?.deriveFromDataset !== undefined) {
    const stats = calculateStandardDeviation(observations, {
      type: options.deriveFromDataset,
    });
    mu = stats.mean;
    sigma = assertPositiveNumber(
      stats.standardDeviation,
      "derived standardDeviation",
      "INVALID_STANDARD_DEVIATION",
    );
  } else {
    throw new MathToolkitError(
      "INVALID_INPUT",
      "calculateZScores requires explicit mean and standardDeviation, or options.deriveFromDataset.",
    );
  }

  return observations.map((obs) => calculateZScore(obs, mu, sigma, options));
}

/**
 * Calculates left-tail, right-tail, and two-sided probabilities for a Z-score
 * assuming a standard normal distribution N(0, 1).
 */
export function calculateZScoreProbability(
  zScore: number,
  options?: ZScoreProbabilityOptions,
): ZScoreProbabilityResult {
  const z = assertFiniteNumber(zScore, "zScore");
  const tail = validateTail(options?.tail);

  const absZ = Math.abs(z);
  const tailArea = 0.5 * erfcNonNegative(absZ * SQRT2_INV);

  const rawLeft = z >= 0 ? 1 - tailArea : tailArea;
  const rawRight = z >= 0 ? tailArea : 1 - tailArea;
  const rawTwoSided = Math.min(1, 2 * tailArea);

  const rawPValue =
    tail === "left"
      ? rawLeft
      : tail === "right"
        ? rawRight
        : rawTwoSided;

  return {
    zScore: applyPrecision(z, options),
    leftTail: applyPrecision(rawLeft, options),
    rightTail: applyPrecision(rawRight, options),
    twoSided: applyPrecision(rawTwoSided, options),
    tail,
    pValue: applyPrecision(rawPValue, options),
  };
}

/**
 * Calculates the p-value for a Z-score under the standard normal distribution.
 * Defaults to `"two-sided"`. Note: a p-value does not prove causation or practical significance.
 */
export function calculatePValue(
  zScore: number,
  options?: ZScoreProbabilityOptions,
): number {
  return calculateZScoreProbability(zScore, options).pValue;
}

/**
 * Computes the Z-score and full normal distribution tail probability summary
 * for an observation given mean and standard deviation.
 */
export function getZScoreSummary(
  observation: number,
  mean: number,
  standardDeviation: number,
  options?: ZScoreProbabilityOptions,
): ZScoreSummary {
  const obs = assertFiniteNumber(observation, "observation");
  const mu = assertFiniteNumber(mean, "mean");
  const sigma = assertPositiveNumber(
    standardDeviation,
    "standardDeviation",
    "INVALID_STANDARD_DEVIATION",
  );
  const z = calculateZScore(obs, mu, sigma);
  const probs = calculateZScoreProbability(z, options);

  return {
    observation: applyPrecision(obs, options),
    mean: applyPrecision(mu, options),
    standardDeviation: applyPrecision(sigma, options),
    ...probs,
  };
}
