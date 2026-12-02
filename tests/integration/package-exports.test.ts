import { describe, it, expect } from "vitest";
import {
  calculateAverage,
  calculateMean,
  calculateMedian,
  calculateMode,
  percentageOf,
  calculatePercentageChange,
  reversePercentage,
  simplifyRatio,
  scaleRatio,
  solveProportion,
  evaluateScientificExpression,
  calculateVariance,
  calculateStandardDeviation,
  calculateZScore,
  standardNormalCdf,
  calculateZScoreProbability,
  MathToolkitError,
  isMathToolkitError,
  roundNumber,
  formatNumber,
  gcd,
} from "../../src";

describe("integration: root package exports", () => {
  it("executes an end-to-end statistical and mathematical workflow from root exports", () => {
    const dataset = [2, 4, 4, 4, 5, 5, 7, 9];
    const avg = calculateAverage(dataset);
    expect(avg.mean).toBe(5);
    expect(avg.median).toBe(4.5);
    expect(avg.modes).toEqual([4]);
    expect(calculateMean(dataset)).toBe(5);
    expect(calculateMedian(dataset)).toBe(4.5);
    expect(calculateMode(dataset).modes).toEqual([4]);

    const sd = calculateStandardDeviation(dataset, { type: "population" });
    expect(sd.standardDeviation).toBe(2);
    expect(calculateVariance(dataset, { type: "population" })).toBe(4);

    const z = calculateZScore(9, sd.mean, sd.standardDeviation);
    expect(z).toBe(2);
    expect(standardNormalCdf(z)).toBeGreaterThan(0.97);
    expect(calculateZScoreProbability(z, { tail: "two-sided" }).pValue).toBeLessThan(0.05);

    expect(percentageOf(25, 200)).toBe(50);
    expect(calculatePercentageChange(50, 75)).toBe(50);
    expect(reversePercentage(50, 25)).toBe(200);

    expect(simplifyRatio([12, 18])).toEqual([2, 3]);
    expect(scaleRatio([2, 3], 4)).toEqual([8, 12]);
    expect(solveProportion(2, 3, 8, null).value).toBe(12);

    expect(evaluateScientificExpression("sqrt(16) + 2^3").value).toBe(12);

    expect(roundNumber(3.14159, 2)).toBe(3.14);
    expect(formatNumber(3.1, { precision: 2 })).toBe("3.10");
    expect(gcd(12, 18)).toBe(6);

    try {
      calculateAverage([]);
    } catch (err) {
      expect(isMathToolkitError(err)).toBe(true);
      if (err instanceof MathToolkitError) {
        expect(err.code).toBe("EMPTY_DATASET");
      }
    }
  });
});
