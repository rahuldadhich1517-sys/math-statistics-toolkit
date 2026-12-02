import { MathToolkitError, assertFiniteResult } from "../shared";

export type AngleMode = "radians" | "degrees";

export interface ScientificFunctionInfo {
  name: string;
  minArgs: number;
  maxArgs: number | null;
  angleSensitive: boolean;
  description: string;
}

interface InternalFunctionDefinition extends ScientificFunctionInfo {
  evaluate: (args: number[], angleMode: AngleMode) => number;
}

const DEG_TO_RAD = Math.PI / 180;
const RAD_TO_DEG = 180 / Math.PI;

function toRadians(value: number, angleMode: AngleMode): number {
  return angleMode === "degrees" ? value * DEG_TO_RAD : value;
}

function fromRadians(value: number, angleMode: AngleMode): number {
  return angleMode === "degrees" ? value * RAD_TO_DEG : value;
}

function computeFactorial(n: number): number {
  if (!Number.isInteger(n) || n < 0) {
    throw new MathToolkitError(
      "INVALID_INPUT",
      `factorial(x) requires a non-negative integer, received ${n}.`,
    );
  }
  if (n > 170) {
    throw new MathToolkitError(
      "NON_FINITE_RESULT",
      `factorial(${n}) exceeds IEEE-754 finite number range (max supported is 170).`,
    );
  }
  let result = 1;
  for (let i = 2; i <= n; i++) {
    result *= i;
  }
  return result;
}

const FUNCTION_DEFINITIONS: Readonly<Record<string, InternalFunctionDefinition>> = {
  sqrt: {
    name: "sqrt",
    minArgs: 1,
    maxArgs: 1,
    angleSensitive: false,
    description: "Square root of x (x >= 0).",
    evaluate: ([x]) => {
      if (x! < 0) {
        throw new MathToolkitError("INVALID_INPUT", "sqrt(x) is undefined for negative numbers.");
      }
      return assertFiniteResult(Math.sqrt(x!), "sqrt");
    },
  },
  cbrt: {
    name: "cbrt",
    minArgs: 1,
    maxArgs: 1,
    angleSensitive: false,
    description: "Cube root of x.",
    evaluate: ([x]) => assertFiniteResult(Math.cbrt(x!), "cbrt"),
  },
  abs: {
    name: "abs",
    minArgs: 1,
    maxArgs: 1,
    angleSensitive: false,
    description: "Absolute value of x.",
    evaluate: ([x]) => assertFiniteResult(Math.abs(x!), "abs"),
  },
  floor: {
    name: "floor",
    minArgs: 1,
    maxArgs: 1,
    angleSensitive: false,
    description: "Greatest integer less than or equal to x.",
    evaluate: ([x]) => assertFiniteResult(Math.floor(x!), "floor"),
  },
  ceil: {
    name: "ceil",
    minArgs: 1,
    maxArgs: 1,
    angleSensitive: false,
    description: "Smallest integer greater than or equal to x.",
    evaluate: ([x]) => assertFiniteResult(Math.ceil(x!), "ceil"),
  },
  round: {
    name: "round",
    minArgs: 1,
    maxArgs: 1,
    angleSensitive: false,
    description: "Rounds x to the nearest integer.",
    evaluate: ([x]) => assertFiniteResult(Math.round(x!), "round"),
  },
  exp: {
    name: "exp",
    minArgs: 1,
    maxArgs: 1,
    angleSensitive: false,
    description: "Exponential function e^x.",
    evaluate: ([x]) => assertFiniteResult(Math.exp(x!), "exp"),
  },
  ln: {
    name: "ln",
    minArgs: 1,
    maxArgs: 1,
    angleSensitive: false,
    description: "Natural logarithm (base e) of x (x > 0).",
    evaluate: ([x]) => {
      if (x! <= 0) {
        throw new MathToolkitError("INVALID_INPUT", "ln(x) requires x > 0.");
      }
      return assertFiniteResult(Math.log(x!), "ln");
    },
  },
  log: {
    name: "log",
    minArgs: 1,
    maxArgs: 1,
    angleSensitive: false,
    description: "Common logarithm (base 10) of x (x > 0).",
    evaluate: ([x]) => {
      if (x! <= 0) {
        throw new MathToolkitError("INVALID_INPUT", "log(x) requires x > 0.");
      }
      return assertFiniteResult(Math.log10(x!), "log");
    },
  },
  log10: {
    name: "log10",
    minArgs: 1,
    maxArgs: 1,
    angleSensitive: false,
    description: "Base-10 logarithm of x (x > 0).",
    evaluate: ([x]) => {
      if (x! <= 0) {
        throw new MathToolkitError("INVALID_INPUT", "log10(x) requires x > 0.");
      }
      return assertFiniteResult(Math.log10(x!), "log10");
    },
  },
  sin: {
    name: "sin",
    minArgs: 1,
    maxArgs: 1,
    angleSensitive: true,
    description: "Sine of x (respects angle mode).",
    evaluate: ([x], angleMode) => {
      if (angleMode === "degrees" && x! % 180 === 0) {
        return 0;
      }
      return assertFiniteResult(Math.sin(toRadians(x!, angleMode)), "sin");
    },
  },
  cos: {
    name: "cos",
    minArgs: 1,
    maxArgs: 1,
    angleSensitive: true,
    description: "Cosine of x (respects angle mode).",
    evaluate: ([x], angleMode) => {
      if (angleMode === "degrees" && Math.abs(((x! % 180) + 180) % 180 - 90) === 0) {
        return 0;
      }
      return assertFiniteResult(Math.cos(toRadians(x!, angleMode)), "cos");
    },
  },
  tan: {
    name: "tan",
    minArgs: 1,
    maxArgs: 1,
    angleSensitive: true,
    description: "Tangent of x (respects angle mode).",
    evaluate: ([x], angleMode) => {
      if (angleMode === "degrees") {
        const mod = ((x! % 180) + 180) % 180;
        if (mod === 90) {
          throw new MathToolkitError(
            "NON_FINITE_RESULT",
            `tan(${x}°) is undefined (vertical asymptote).`,
          );
        }
        if (mod === 0) {
          return 0;
        }
      }
      return assertFiniteResult(Math.tan(toRadians(x!, angleMode)), "tan");
    },
  },
  asin: {
    name: "asin",
    minArgs: 1,
    maxArgs: 1,
    angleSensitive: true,
    description: "Inverse sine of x in [-1, 1] (returns result in selected angle mode).",
    evaluate: ([x], angleMode) => {
      if (x! < -1 || x! > 1) {
        throw new MathToolkitError("INVALID_INPUT", "asin(x) requires -1 <= x <= 1.");
      }
      return assertFiniteResult(fromRadians(Math.asin(x!), angleMode), "asin");
    },
  },
  acos: {
    name: "acos",
    minArgs: 1,
    maxArgs: 1,
    angleSensitive: true,
    description: "Inverse cosine of x in [-1, 1] (returns result in selected angle mode).",
    evaluate: ([x], angleMode) => {
      if (x! < -1 || x! > 1) {
        throw new MathToolkitError("INVALID_INPUT", "acos(x) requires -1 <= x <= 1.");
      }
      return assertFiniteResult(fromRadians(Math.acos(x!), angleMode), "acos");
    },
  },
  atan: {
    name: "atan",
    minArgs: 1,
    maxArgs: 1,
    angleSensitive: true,
    description: "Inverse tangent of x (returns result in selected angle mode).",
    evaluate: ([x], angleMode) =>
      assertFiniteResult(fromRadians(Math.atan(x!), angleMode), "atan"),
  },
  sinh: {
    name: "sinh",
    minArgs: 1,
    maxArgs: 1,
    angleSensitive: false,
    description: "Hyperbolic sine of x.",
    evaluate: ([x]) => assertFiniteResult(Math.sinh(x!), "sinh"),
  },
  cosh: {
    name: "cosh",
    minArgs: 1,
    maxArgs: 1,
    angleSensitive: false,
    description: "Hyperbolic cosine of x.",
    evaluate: ([x]) => assertFiniteResult(Math.cosh(x!), "cosh"),
  },
  tanh: {
    name: "tanh",
    minArgs: 1,
    maxArgs: 1,
    angleSensitive: false,
    description: "Hyperbolic tangent of x.",
    evaluate: ([x]) => assertFiniteResult(Math.tanh(x!), "tanh"),
  },
  min: {
    name: "min",
    minArgs: 1,
    maxArgs: null,
    angleSensitive: false,
    description: "Minimum of one or more arguments.",
    evaluate: (args) => assertFiniteResult(Math.min(...args), "min"),
  },
  max: {
    name: "max",
    minArgs: 1,
    maxArgs: null,
    angleSensitive: false,
    description: "Maximum of one or more arguments.",
    evaluate: (args) => assertFiniteResult(Math.max(...args), "max"),
  },
  pow: {
    name: "pow",
    minArgs: 2,
    maxArgs: 2,
    angleSensitive: false,
    description: "Raises x to the power y (x^y).",
    evaluate: ([x, y]) => assertFiniteResult(Math.pow(x!, y!), "pow"),
  },
  factorial: {
    name: "factorial",
    minArgs: 1,
    maxArgs: 1,
    angleSensitive: false,
    description: "Factorial n! for integer 0 <= n <= 170.",
    evaluate: ([x]) => computeFactorial(x!),
  },
};

export function getScientificFunctions(): ScientificFunctionInfo[] {
  return Object.values(FUNCTION_DEFINITIONS).map(
    ({ name, minArgs, maxArgs, angleSensitive, description }) => ({
      name,
      minArgs,
      maxArgs,
      angleSensitive,
      description,
    }),
  );
}

export function evaluateScientificFunction(
  name: string,
  args: number[],
  angleMode: AngleMode,
  position?: number,
): number {
  const key = name.toLowerCase();
  const def = Object.prototype.hasOwnProperty.call(FUNCTION_DEFINITIONS, key)
    ? FUNCTION_DEFINITIONS[key]
    : undefined;

  if (!def) {
    throw new MathToolkitError(
      "UNKNOWN_FUNCTION",
      `Unknown function "${name}".`,
      { position },
    );
  }

  if (args.length < def.minArgs) {
    throw new MathToolkitError(
      "INVALID_INPUT",
      `Function "${def.name}" requires at least ${def.minArgs} argument(s), received ${args.length}.`,
      { position },
    );
  }

  if (def.maxArgs !== null && args.length > def.maxArgs) {
    throw new MathToolkitError(
      "INVALID_INPUT",
      `Function "${def.name}" accepts at most ${def.maxArgs} argument(s), received ${args.length}.`,
      { position },
    );
  }

  return def.evaluate(args, angleMode);
}
