import { describe, it, expect } from "vitest";
import {
  calculateVariance,
  calculateStandardDeviation,
  calculatePopulationVariance,
  calculateSampleVariance,
  calculatePopulationStandardDeviation,
  calculateSampleStandardDeviation,
  getStandardDeviationSummary,
} from "../../src/standard-deviation";
import { MathToolkitError } from "../../src/shared";

describe("standard-deviation", () => {
  it("matches the prompt example for population standard deviation", () => {
    const data = [2, 4, 4, 4, 5, 5, 7, 9];
    const result = calculateStandardDeviation(data, { type: "population" });
    expect(result).toEqual({
      mean: 5,
      variance: 4,
      standardDeviation: 2,
      type: "population",
      count: 8,
    });
  });

  it("computes population and sample variance and standard deviation", () => {
    const data = [2, 4, 4, 4, 5, 5, 7, 9];
    expect(calculatePopulationVariance(data)).toBe(4);
    expect(calculatePopulationStandardDeviation(data)).toBe(2);
    expect(calculateSampleVariance(data)).toBeCloseTo(32 / 7, 12);
    expect(calculateSampleStandardDeviation(data)).toBeCloseTo(Math.sqrt(32 / 7), 12);
    expect(calculateVariance(data, { type: "sample" })).toBeCloseTo(32 / 7, 12);
  });

  it("handles constant, negative, and decimal datasets", () => {
    expect(calculatePopulationStandardDeviation([5, 5, 5, 5])).toBe(0);
    expect(calculateSampleStandardDeviation([5, 5, 5, 5])).toBe(0);
    expect(calculatePopulationStandardDeviation([-2, -1, 0, 1, 2])).toBeCloseTo(
      Math.SQRT2,
      12,
    );
    expect(calculatePopulationVariance([0.5, 1.5, 2.5])).toBeCloseTo(2 / 3, 12);
  });

  it("avoids catastrophic cancellation for large offset values (Welford stability)", () => {
    const offset = 1e9;
    const data = [offset + 1, offset + 2, offset + 3, offset + 4, offset + 5];
    expect(calculateSampleVariance(data)).toBeCloseTo(2.5, 10);
    expect(calculatePopulationVariance(data)).toBeCloseTo(2, 10);
  });

  it("does not mutate the input array", () => {
    const data = [9, 2, 7, 4];
    const copy = [...data];
    getStandardDeviationSummary(data);
    expect(data).toEqual(copy);
  });

  it("returns complete dispersion summary", () => {
    expect(getStandardDeviationSummary([2, 4, 4, 4, 5, 5, 7, 9])).toEqual({
      count: 8,
      sum: 40,
      mean: 5,
      variance: 4,
      standardDeviation: 2,
      min: 2,
      max: 9,
      range: 7,
      type: "population",
    });
  });

  it("rejects empty datasets, one-element samples, and invalid inputs", () => {
    expect(() => calculateVariance([])).toThrow(MathToolkitError);
    expect(() => calculateSampleVariance([42])).toThrow(MathToolkitError);
    expect(() => calculateSampleStandardDeviation([42])).toThrow(MathToolkitError);
    expect(calculatePopulationStandardDeviation([42])).toBe(0);
    expect(() => calculateVariance([1, NaN])).toThrow(MathToolkitError);
    expect(() =>
      calculateVariance([1, 2], { type: "invalid" as "population" }),
    ).toThrow(MathToolkitError);
  });
});
