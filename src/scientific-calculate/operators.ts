export type BinaryOperatorSymbol = "+" | "-" | "*" | "/" | "%" | "^";
export type UnaryOperatorSymbol = "+" | "-";

export interface BinaryOperatorDefinition {
  symbol: BinaryOperatorSymbol;
  precedence: number;
  associativity: "left" | "right";
}

export const BINARY_OPERATORS: Readonly<Record<BinaryOperatorSymbol, BinaryOperatorDefinition>> = {
  "+": { symbol: "+", precedence: 10, associativity: "left" },
  "-": { symbol: "-", precedence: 10, associativity: "left" },
  "*": { symbol: "*", precedence: 20, associativity: "left" },
  "/": { symbol: "/", precedence: 20, associativity: "left" },
  "%": { symbol: "%", precedence: 20, associativity: "left" },
  "^": { symbol: "^", precedence: 40, associativity: "right" },
};

/**
 * Prefix unary operators bind tighter than `* / %` (20) but looser than `^` (40)
 * so `-2^2` evaluates as `-(2^2) = -4`, matching standard mathematical convention.
 */
export const UNARY_PRECEDENCE = 30;

export function isBinaryOperator(symbol: string): symbol is BinaryOperatorSymbol {
  return Object.prototype.hasOwnProperty.call(BINARY_OPERATORS, symbol);
}
