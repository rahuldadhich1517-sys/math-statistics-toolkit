import { describe, it, expect } from "vitest";
import {
  evaluateScientificExpression,
  parseScientificExpression,
  tokenizeExpression,
  getScientificConstants,
  getScientificFunctions,
  getScientificCalculatorOptions,
} from "../../src/scientific-calculate";
import { MathToolkitError } from "../../src/shared";

describe("scientific-calculate", () => {
  describe("operators, precedence, and associativity", () => {
    it("evaluates all binary and unary operators with proper precedence", () => {
      expect(evaluateScientificExpression("2 + 3 * 4").value).toBe(14);
      expect(evaluateScientificExpression("(2 + 3) * 4").value).toBe(20);
      expect(evaluateScientificExpression("10 - 3 - 2").value).toBe(5);
      expect(evaluateScientificExpression("20 / 4 * 2").value).toBe(10);
      expect(evaluateScientificExpression("17 % 5").value).toBe(2);
      expect(evaluateScientificExpression("+5 + -2").value).toBe(3);
    });

    it("evaluates exponentiation as right-associative and handles unary minus precedence", () => {
      expect(evaluateScientificExpression("2^3^2").value).toBe(512);
      expect(evaluateScientificExpression("-2^2").value).toBe(-4);
      expect(evaluateScientificExpression("(-2)^2").value).toBe(4);
      expect(evaluateScientificExpression("2^-2").value).toBe(0.25);
    });

    it("supports scientific notation and nested parentheses", () => {
      expect(evaluateScientificExpression("1.5e6 + 2.5e5").value).toBe(1_750_000);
      expect(evaluateScientificExpression("1e-3 * 1000").value).toBe(1);
      expect(evaluateScientificExpression("(((2 + 3)) * (4 - 1))").value).toBe(15);
    });
  });

  describe("functions and constants", () => {
    it("evaluates all supported constants", () => {
      expect(evaluateScientificExpression("pi").value).toBe(Math.PI);
      expect(evaluateScientificExpression("e").value).toBe(Math.E);
      expect(evaluateScientificExpression("tau").value).toBe(2 * Math.PI);
      expect(evaluateScientificExpression("sqrt2").value).toBe(Math.SQRT2);
      expect(evaluateScientificExpression("ln2").value).toBe(Math.LN2);
      expect(evaluateScientificExpression("ln10").value).toBe(Math.LN10);
      expect(evaluateScientificExpression("log2e").value).toBe(Math.LOG2E);
      expect(evaluateScientificExpression("log10e").value).toBe(Math.LOG10E);
    });

    it("evaluates algebraic, logarithmic, rounding, and hyperbolic functions", () => {
      expect(evaluateScientificExpression("sqrt(16)").value).toBe(4);
      expect(evaluateScientificExpression("cbrt(-27)").value).toBe(-3);
      expect(evaluateScientificExpression("abs(-42.5)").value).toBe(42.5);
      expect(evaluateScientificExpression("floor(3.9)").value).toBe(3);
      expect(evaluateScientificExpression("ceil(3.1)").value).toBe(4);
      expect(evaluateScientificExpression("round(3.6)").value).toBe(4);
      expect(evaluateScientificExpression("exp(0)").value).toBe(1);
      expect(evaluateScientificExpression("ln(e)").value).toBe(1);
      expect(evaluateScientificExpression("log(1000)").value).toBe(3);
      expect(evaluateScientificExpression("log10(100)").value).toBe(2);
      expect(evaluateScientificExpression("sinh(0)").value).toBe(0);
      expect(evaluateScientificExpression("cosh(0)").value).toBe(1);
      expect(evaluateScientificExpression("tanh(0)").value).toBe(0);
      expect(evaluateScientificExpression("min(5, -2, 8, 1)").value).toBe(-2);
      expect(evaluateScientificExpression("max(5, -2, 8, 1)").value).toBe(8);
      expect(evaluateScientificExpression("pow(2, 10)").value).toBe(1024);
      expect(evaluateScientificExpression("factorial(5)").value).toBe(120);
      expect(evaluateScientificExpression("factorial(0)").value).toBe(1);
    });

    it("respects radians and degrees angle modes for trig and inverse trig", () => {
      expect(
        evaluateScientificExpression("sin(pi / 2)", { angleMode: "radians" }).value,
      ).toBeCloseTo(1, 15);
      expect(
        evaluateScientificExpression("sin(30)", { angleMode: "degrees" }).value,
      ).toBeCloseTo(0.5, 15);
      expect(
        evaluateScientificExpression("cos(90)", { angleMode: "degrees" }).value,
      ).toBe(0);
      expect(
        evaluateScientificExpression("tan(45)", { angleMode: "degrees" }).value,
      ).toBeCloseTo(1, 15);
      expect(
        evaluateScientificExpression("asin(0.5)", { angleMode: "degrees" }).value,
      ).toBeCloseTo(30, 12);
      expect(
        evaluateScientificExpression("acos(0)", { angleMode: "degrees" }).value,
      ).toBeCloseTo(90, 12);
      expect(
        evaluateScientificExpression("atan(1)", { angleMode: "degrees" }).value,
      ).toBeCloseTo(45, 12);
    });

    it("supports optional precision formatting in result", () => {
      const res = evaluateScientificExpression("1 / 3", { precision: 4 });
      expect(res.value).toBe(0.3333);
      expect(res.formatted).toBe("0.3333");
      expect(res.isFinite).toBe(true);
      expect(res.angleMode).toBe("radians");
    });
  });

  describe("metadata, tokenizer, and parser APIs", () => {
    it("exposes constants, functions, and default options", () => {
      expect(getScientificConstants().length).toBeGreaterThanOrEqual(8);
      expect(getScientificFunctions().length).toBeGreaterThanOrEqual(22);
      expect(getScientificCalculatorOptions()).toEqual({
        angleMode: "radians",
        maxExpressionLength: 2000,
        maxTokenCount: 500,
        maxNestingDepth: 64,
      });
    });

    it("tokenizes and parses expressions into AST", () => {
      const tokens = tokenizeExpression("2 + sin(pi)");
      expect(tokens.map((t) => t.type)).toEqual([
        "number",
        "operator",
        "identifier",
        "lparen",
        "identifier",
        "rparen",
      ]);

      const ast = parseScientificExpression("2 + 3 * 4");
      expect(ast.type).toBe("binary");
    });
  });

  describe("validation, limits, and security (no eval / no code execution)", () => {
    it("rejects JavaScript injection and property-access attempts safely", () => {
      const maliciousInputs = [
        "alert(1)",
        "globalThis",
        "constructor.constructor('return process')()",
        "process.exit()",
        "window.location",
        "({}).constructor",
        "(() => 1)()",
        "1; console.log(1)",
        "`hello`",
        "Math.random()",
        "__proto__",
      ];

      for (const payload of maliciousInputs) {
        expect(() => evaluateScientificExpression(payload)).toThrow(MathToolkitError);
      }
    });

    it("enforces length, token count, and nesting depth limits", () => {
      expect(() =>
        evaluateScientificExpression("1 + 2", { maxExpressionLength: 3 }),
      ).toThrow(MathToolkitError);
      expect(() =>
        evaluateScientificExpression("1 + 2 + 3", { maxTokenCount: 3 }),
      ).toThrow(MathToolkitError);
      expect(() =>
        evaluateScientificExpression("((((1))))", { maxNestingDepth: 2 }),
      ).toThrow(MathToolkitError);
    });

    it("rejects division by zero, domain errors, and malformed syntax", () => {
      expect(() => evaluateScientificExpression("10 / 0")).toThrow(MathToolkitError);
      expect(() => evaluateScientificExpression("10 % 0")).toThrow(MathToolkitError);
      expect(() => evaluateScientificExpression("sqrt(-1)")).toThrow(MathToolkitError);
      expect(() => evaluateScientificExpression("ln(0)")).toThrow(MathToolkitError);
      expect(() => evaluateScientificExpression("log(-5)")).toThrow(MathToolkitError);
      expect(() => evaluateScientificExpression("asin(2)")).toThrow(MathToolkitError);
      expect(() => evaluateScientificExpression("acos(-2)")).toThrow(MathToolkitError);
      expect(() => evaluateScientificExpression("factorial(-1)")).toThrow(MathToolkitError);
      expect(() => evaluateScientificExpression("factorial(1.5)")).toThrow(MathToolkitError);
      expect(() => evaluateScientificExpression("factorial(171)")).toThrow(MathToolkitError);
      expect(() =>
        evaluateScientificExpression("tan(90)", { angleMode: "degrees" }),
      ).toThrow(MathToolkitError);
      expect(() => evaluateScientificExpression("")).toThrow(MathToolkitError);
      expect(() => evaluateScientificExpression("(1 + 2")).toThrow(MathToolkitError);
      expect(() => evaluateScientificExpression("1.2.3")).toThrow(MathToolkitError);
      expect(() => evaluateScientificExpression("1e")).toThrow(MathToolkitError);
      expect(() => evaluateScientificExpression("sin()")).toThrow(MathToolkitError);
      expect(() => evaluateScientificExpression("pow(2)")).toThrow(MathToolkitError);
      expect(() => evaluateScientificExpression("pow(2, 3, 4)")).toThrow(MathToolkitError);
      expect(() =>
        evaluateScientificExpression("1 + 2", { angleMode: "gradians" as "radians" }),
      ).toThrow(MathToolkitError);
    });
  });
});
