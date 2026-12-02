import { describe, it, expect } from "vitest";
import {
  simplifyRatio,
  scaleRatio,
  solveProportion,
  parseRatio,
  isValidRatio,
  compareRatios,
  getRatioSummary,
} from "../../src/ratio-calculate";
import { MathToolkitError } from "../../src/shared";

describe("ratio-calculate", () => {
  it("simplifies integer, multi-part, and decimal ratios", () => {
    expect(simplifyRatio([12, 18])).toEqual([2, 3]);
    expect(simplifyRatio([10, 20, 30])).toEqual([1, 2, 3]);
    expect(simplifyRatio([1.5, 2.25])).toEqual([2, 3]);
    expect(simplifyRatio([0, 15, 25])).toEqual([0, 3, 5]);
    expect(simplifyRatio("12 : 18")).toEqual([2, 3]);
  });

  it("normalizes negative signs consistently", () => {
    expect(simplifyRatio([-4, -6])).toEqual([2, 3]);
    expect(simplifyRatio([-4, 6])).toEqual([2, -3]);
    expect(simplifyRatio([4, -6])).toEqual([2, -3]);
  });

  it("scales ratios by multiplier, targetFirst, and targetTotal", () => {
    expect(scaleRatio([2, 3], 5)).toEqual([10, 15]);
    expect(scaleRatio([2, 3], { multiplier: 2.5 })).toEqual([5, 7.5]);
    expect(scaleRatio([2, 3], { targetFirst: 10 })).toEqual([10, 15]);
    expect(scaleRatio([2, 3], { targetTotal: 100 })).toEqual([40, 60]);
  });

  it("solves proportions for any missing position", () => {
    expect(solveProportion(null, 4, 3, 6).value).toBe(2);
    expect(solveProportion(2, null, 3, 6).value).toBe(4);
    expect(solveProportion(2, 4, null, 6).value).toBe(3);
    expect(solveProportion(2, 4, 3, null).value).toBe(6);
  });

  it("parses and validates ratios", () => {
    expect(parseRatio(" 1.5 : 2.5 : 3.5 ")).toEqual([1.5, 2.5, 3.5]);
    expect(parseRatio("10 / 20", { delimiter: "/" })).toEqual([10, 20]);
    expect(isValidRatio("1:2:3")).toBe(true);
    expect(isValidRatio([1, 2])).toBe(true);
    expect(isValidRatio([0, 0])).toBe(false);
    expect(isValidRatio("invalid")).toBe(false);
    expect(isValidRatio(123)).toBe(false);
  });

  it("compares ratios accurately without floating-point drift", () => {
    expect(compareRatios([0.1, 0.2], [1, 2])).toEqual({
      equivalent: true,
      simplifiedA: [1, 2],
      simplifiedB: [1, 2],
    });
    expect(compareRatios([-2, 3], [2, -3]).equivalent).toBe(true);
    expect(compareRatios([1, 2], [1, 2, 3]).equivalent).toBe(false);
  });

  it("returns ratio summary", () => {
    expect(getRatioSummary([1, 3])).toEqual({
      original: [1, 3],
      simplified: [1, 3],
      termsCount: 2,
      sum: 4,
      percentages: [25, 75],
      unitRatio: [1, 3],
    });
    expect(getRatioSummary([0, 5]).unitRatio).toBeNull();
    expect(getRatioSummary([-2, 2]).percentages).toBeNull();
  });

  it("rejects invalid ratios, zero denominators, and unsafe integers", () => {
    expect(() => simplifyRatio([0, 0])).toThrow(MathToolkitError);
    expect(() => simplifyRatio([5])).toThrow(MathToolkitError);
    expect(() => simplifyRatio([1, NaN])).toThrow(MathToolkitError);
    expect(() => simplifyRatio([1e-18, 1])).toThrow(MathToolkitError);
    expect(() => parseRatio("")).toThrow(MathToolkitError);
    expect(() => parseRatio("1::2")).toThrow(MathToolkitError);
    expect(() => parseRatio("1:abc")).toThrow(MathToolkitError);
    expect(() => scaleRatio([0, 3], { targetFirst: 5 })).toThrow(MathToolkitError);
    expect(() => scaleRatio([-2, 2], { targetTotal: 10 })).toThrow(MathToolkitError);
    expect(() => solveProportion(null, null, 1, 2)).toThrow(MathToolkitError);
    expect(() => solveProportion(0, 2, 3, null)).toThrow(MathToolkitError);
  });
});
