import { describe, it, expect } from "vitest";
import {
  calculatePercentage,
  percentageOf,
  calculatePercentageChange,
  calculatePercentageDifference,
  reversePercentage,
  calculatePercentageIncrease,
  calculatePercentageDecrease,
  getPercentageSummary,
} from "../../src/percentage-calculate";
import { MathToolkitError } from "../../src/shared";

describe("percentage-calculate", () => {
  it("computes percentageOf and calculatePercentage", () => {
    expect(percentageOf(20, 500)).toBe(100);
    expect(percentageOf(12.5, 200)).toBe(25);
    expect(calculatePercentage(50, 200)).toBe(25);
    expect(calculatePercentage(1, 3, { precision: 2 })).toBe(33.33);
  });

  it("computes percentage change including negative values", () => {
    expect(calculatePercentageChange(100, 125)).toBe(25);
    expect(calculatePercentageChange(100, 75)).toBe(-25);
    expect(calculatePercentageChange(-100, -50)).toBe(50);
  });

  it("computes percentage difference", () => {
    expect(calculatePercentageDifference(100, 150)).toBe(40);
    expect(calculatePercentageDifference(150, 100)).toBe(40);
    expect(calculatePercentageDifference(50, 50)).toBe(0);
  });

  it("computes reverse percentage across all modes", () => {
    expect(reversePercentage(80, 20)).toBe(400);
    expect(reversePercentage(120, 20, { mode: "increase" })).toBe(100);
    expect(reversePercentage(80, 20, { mode: "decrease" })).toBe(100);
  });

  it("computes increase and decrease final values", () => {
    expect(calculatePercentageIncrease(200, 15)).toBe(230);
    expect(calculatePercentageDecrease(200, 15)).toBe(170);
  });

  it("computes getPercentageSummary", () => {
    expect(getPercentageSummary(100, 125, { precision: 2 })).toEqual({
      oldValue: 100,
      newValue: 125,
      absoluteChange: 25,
      percentageChange: 25,
      percentageDifference: 22.22,
      percentagePoints: 25,
      direction: "increase",
    });

    expect(getPercentageSummary(100, 80).direction).toBe("decrease");
    expect(getPercentageSummary(100, 100).direction).toBe("no-change");
  });

  it("rejects zero denominators and non-finite inputs", () => {
    expect(() => calculatePercentage(10, 0)).toThrow(MathToolkitError);
    expect(() => calculatePercentageChange(0, 50)).toThrow(MathToolkitError);
    expect(() => calculatePercentageDifference(0, 0)).toThrow(MathToolkitError);
    expect(() => reversePercentage(100, 0)).toThrow(MathToolkitError);
    expect(() => reversePercentage(100, 100, { mode: "decrease" })).toThrow(MathToolkitError);
    expect(() => reversePercentage(100, -100, { mode: "increase" })).toThrow(MathToolkitError);
    expect(() => percentageOf(NaN, 100)).toThrow(MathToolkitError);
    expect(() => percentageOf(10, Infinity)).toThrow(MathToolkitError);
  });

  it("supports rounding modes", () => {
    expect(calculatePercentage(1, 8, { precision: 1, roundingMode: "half-up" })).toBe(12.5);
    expect(calculatePercentage(1, 8, { precision: 1, roundingMode: "half-even" })).toBe(12.5);
    expect(calculatePercentage(1, 8, { precision: 1, roundingMode: "floor" })).toBe(12.5);
    expect(calculatePercentage(1, 3, { precision: 2, roundingMode: "ceil" })).toBe(33.34);
  });
});
