export interface ScientificConstantInfo {
  name: string;
  value: number;
  description: string;
}

/**
 * Supported mathematical constants (exact IEEE-754 double-precision values from JS Math).
 */
export const SCIENTIFIC_CONSTANTS: Readonly<Record<string, ScientificConstantInfo>> = {
  pi: {
    name: "pi",
    value: Math.PI,
    description: "Ratio of a circle's circumference to its diameter (π ≈ 3.141592653589793).",
  },
  e: {
    name: "e",
    value: Math.E,
    description: "Euler's number, base of natural logarithms (e ≈ 2.718281828459045).",
  },
  tau: {
    name: "tau",
    value: 2 * Math.PI,
    description: "Full circle constant equal to 2π (τ ≈ 6.283185307179586).",
  },
  sqrt2: {
    name: "sqrt2",
    value: Math.SQRT2,
    description: "Square root of 2 (√2 ≈ 1.4142135623730951).",
  },
  ln2: {
    name: "ln2",
    value: Math.LN2,
    description: "Natural logarithm of 2 (ln 2 ≈ 0.6931471805599453).",
  },
  ln10: {
    name: "ln10",
    value: Math.LN10,
    description: "Natural logarithm of 10 (ln 10 ≈ 2.302585092994046).",
  },
  log2e: {
    name: "log2e",
    value: Math.LOG2E,
    description: "Base-2 logarithm of e (log2(e) ≈ 1.4426950408889634).",
  },
  log10e: {
    name: "log10e",
    value: Math.LOG10E,
    description: "Base-10 logarithm of e (log10(e) ≈ 0.4342944819032518).",
  },
};

export function getScientificConstants(): ScientificConstantInfo[] {
  return Object.values(SCIENTIFIC_CONSTANTS);
}

export function resolveScientificConstant(name: string): number | undefined {
  const key = name.toLowerCase();
  return SCIENTIFIC_CONSTANTS[key]?.value;
}
