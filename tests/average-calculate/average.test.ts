import { describe, it, expect } from "vitest";
import {
  calculateAverage,
  calculateMean,
  calculateMedian,
  calculateMode,
  getAverageSummary,
  validateDataset,
} from "../../src/average-calculate";
import { MathToolkitError } from "../../src/shared";

describe("average-calculate", () => {
  it("computes the prompt example accurately", () => {
    const input = [2, 4, 4, 6, 8];
    const result = calculateAverage(input);
    expect(result).toEqual({
      count: 5,
      sum: 24,
      mean: 4.8,
      median: 4,
      modes: [4],
      min: 2,
      max: 8,
      range: 6,
    });
  });

  it("does not mutate the original dataset", () => {
    const input = [10, 2, 8, 4, 6];
    const snapshot = [...input];
    calculateAverage(input);
    calculateMedian(input);
    calculateMean(input);
    calculateMode(input);
    expect(input).toEqual(snapshot);
  });

  describe("calculateMean", () => {
    it("handles positive, negative, and decimal values", () => {
      expect(calculateMean([-10, -5, 0, 5, 10])).toBe(0);
      expect(calculateMean([0.1, 0.2, 0.3], { precision: 10 })).toBeCloseTo(0.2, 10);
    });

    it("handles large datasets with compensated summation", () => {
      const large = Array.from({ length: 100_000 }, (_, i) => i + 1);
      expect(calculateMean(large)).toBe(50_000.5);

      // Ill-conditioned summation: 1e16 + 1 + 1 ... - 1e16
      const illConditioned = [1e16, 1, 1, 1, 1, -1e16];
      expect(calculateMean(illConditioned)).toBeCloseTo(4 / 6, 12);
    });
  });

  describe("calculateMedian", () => {
    it("handles odd and even counts, unsorted and duplicate values", () => {
      expect(calculateMedian([9, 1, 5])).toBe(5);
      expect(calculateMedian([10, 2, 4, 8])).toBe(6);
      expect(calculateMedian([3, 3, 3, 7])).toBe(3);
      expect(calculateMedian([1.5, 2.5, 3.5, 4.5])).toBe(3);
    });
  });

  describe("calculateMode", () => {
    it("distinguishes no mode, single mode, and multiple modes", () => {
      expect(calculateMode([1, 2, 3, 4])).toEqual({
        modes: [],
        frequency: 1,
        hasMode: false,
        isMultimodal: false,
      });

      expect(calculateMode([1, 2, 2, 3])).toEqual({
        modes: [2],
        frequency: 2,
        hasMode: true,
        isMultimodal: false,
      });

      expect(calculateMode([4, 2, 4, 2, 1])).toEqual({
        modes: [2, 4],
        frequency: 2,
        hasMode: true,
        isMultimodal: true,
      });
    });

    it("normalizes -0 and +0 in mode counting", () => {
      expect(calculateMode([-0, 0, 5])).toEqual({
        modes: [0],
        frequency: 2,
        hasMode: true,
        isMultimodal: false,
      });
    });
  });

  describe("getAverageSummary & validateDataset", () => {
    it("returns extended summary with modality metadata", () => {
      const summary = getAverageSummary([1, 2, 2, 3, 3]);
      expect(summary).toEqual({
        count: 5,
        sum: 11,
        mean: 2.2,
        median: 2,
        modes: [2, 3],
        min: 1,
        max: 3,
        range: 2,
        modeFrequency: 2,
        hasMode: true,
        isMultimodal: true,
      });
    });

    it("validates datasets and rejects invalid inputs", () => {
      expect(validateDataset([1, 2, 3])).toEqual({ valid: true, count: 3 });
      expect(validateDataset([])).toMatchObject({ valid: false, code: "EMPTY_DATASET" });
      expect(validateDataset([1, NaN])).toMatchObject({ valid: false, code: "NON_FINITE_NUMBER" });
      expect(validateDataset([1, Infinity])).toMatchObject({ valid: false, code: "NON_FINITE_NUMBER" });
      expect(validateDataset("not-an-array")).toMatchObject({ valid: false, code: "INVALID_INPUT" });
      expect(validateDataset([1, "2"])).toMatchObject({ valid: false, code: "INVALID_INPUT" });
    });

    it("throws MathToolkitError on empty or invalid datasets", () => {
      expect(() => calculateAverage([])).toThrow(MathToolkitError);
      expect(() => calculateMean([1, NaN])).toThrow(MathToolkitError);
      expect(() => calculateMedian([Infinity])).toThrow(MathToolkitError);
    });
  });
});
