import { describe, it, expect } from "vitest";
import {
  calculateZScore,
  calculateZScores,
  standardNormalCdf,
  standardNormalSurvival,
  calculateZScoreProbability,
  calculatePValue,
  getZScoreSummary,
} from "../../src/z-score";
import { MathToolkitError } from "../../src/shared";

describe("z-score", () => {
  it("computes positive, negative, and zero Z-scores", () => {
    expect(calculateZScore(85, 75, 5)).toBe(2);
    expect(calculateZScore(65, 75, 5)).toBe(-2);
    expect(calculateZScore(75, 75, 5)).toBe(0);
  });

  it("computes batch Z-scores with explicit parameters or explicit derivation", () => {
    expect(calculateZScores([70, 75, 80], 75, 5)).toEqual([-1, 0, 1]);
    const derived = calculateZScores([2, 4, 4, 4, 5, 5, 7, 9], undefined, undefined, {
      deriveFromDataset: "population",
    });
    expect(derived).toEqual([-1.5, -0.5, -0.5, -0.5, 0, 0, 1, 2]);
  });

  it("matches standard normal CDF reference values and symmetry", () => {
    expect(standardNormalCdf(0)).toBe(0.5);
    expect(standardNormalSurvival(0)).toBe(0.5);
    expect(standardNormalCdf(0.25)).toBeCloseTo(0.5987063256829237, 12);
    expect(standardNormalCdf(-0.25)).toBeCloseTo(1 - 0.5987063256829237, 12);
    expect(standardNormalCdf(1)).toBeCloseTo(0.8413447460685429, 10);
    expect(standardNormalCdf(-1)).toBeCloseTo(1 - 0.8413447460685429, 10);

    const pos196 = calculateZScoreProbability(1.96, { tail: "two-sided" });
    const neg196 = calculateZScoreProbability(-1.96, { tail: "two-sided" });
    expect(pos196.twoSided).toBeCloseTo(0.05, 4);
    expect(neg196.twoSided).toBe(pos196.twoSided);
    expect(pos196.leftTail).toBeCloseTo(neg196.rightTail, 12);
    expect(pos196.rightTail).toBeCloseTo(neg196.leftTail, 12);
  });

  it("maintains numerical stability in extreme tails", () => {
    // At z = 8, Phi(8) = 1 - 6.220960574271785e-16; survival must not collapse to 0
    const s8 = standardNormalSurvival(8);
    expect(s8).toBeGreaterThan(6e-16);
    expect(s8).toBeLessThan(6.5e-16);

    // At z = -8, CDF must match survival(8)
    expect(standardNormalCdf(-8)).toBeCloseTo(s8, 25);

    // Extreme underflow behaves predictably
    expect(standardNormalSurvival(40)).toBe(0);
    expect(standardNormalCdf(-40)).toBe(0);
  });

  it("computes left, right, and two-sided p-values and full summary", () => {
    expect(calculatePValue(1.96, { tail: "right" })).toBeCloseTo(0.025, 3);
    expect(calculatePValue(1.96, { tail: "left" })).toBeCloseTo(0.975, 3);
    expect(calculatePValue(1.96, { tail: "two-sided" })).toBeCloseTo(0.05, 4);

    const summary = getZScoreSummary(19.6, 0, 10, { tail: "two-sided", precision: 4 });
    expect(summary).toEqual({
      observation: 19.6,
      mean: 0,
      standardDeviation: 10,
      zScore: 1.96,
      leftTail: 0.975,
      rightTail: 0.025,
      twoSided: 0.05,
      tail: "two-sided",
      pValue: 0.05,
    });
  });

  it("rejects zero/negative standard deviation and invalid inputs", () => {
    expect(() => calculateZScore(10, 5, 0)).toThrow(MathToolkitError);
    expect(() => calculateZScore(10, 5, -2)).toThrow(MathToolkitError);
    expect(() => calculateZScore(NaN, 5, 2)).toThrow(MathToolkitError);
    expect(() => calculateZScores([1, 2, 3])).toThrow(MathToolkitError);
    expect(() =>
      calculateZScoreProbability(1, { tail: "invalid" as "two-sided" }),
    ).toThrow(MathToolkitError);
  });
});
