import { MathToolkitError } from "../shared";
import { isBinaryOperator } from "./operators";

export type TokenType =
  | "number"
  | "identifier"
  | "operator"
  | "lparen"
  | "rparen"
  | "comma";

export interface Token {
  type: TokenType;
  value: string;
  position: number;
}

export interface TokenizerOptions {
  maxExpressionLength?: number;
  maxTokenCount?: number;
}

export const DEFAULT_MAX_EXPRESSION_LENGTH = 2000;
export const DEFAULT_MAX_TOKEN_COUNT = 500;

function isDigit(ch: string): boolean {
  return ch >= "0" && ch <= "9";
}

function isIdentifierStart(ch: string): boolean {
  return (ch >= "a" && ch <= "z") || (ch >= "A" && ch <= "Z") || ch === "_";
}

function isIdentifierPart(ch: string): boolean {
  return isIdentifierStart(ch) || isDigit(ch);
}

/**
 * Tokenizes a mathematical expression into numbers, identifiers, operators,
 * parentheses, and commas. Rejects all non-mathematical syntax (quotes,
 * property access dots outside numbers, semicolons, brackets, etc.).
 */
export function tokenizeExpression(
  expression: string,
  options?: TokenizerOptions,
): Token[] {
  if (typeof expression !== "string") {
    throw new MathToolkitError(
      "INVALID_EXPRESSION",
      `Expression must be a string, received ${typeof expression}.`,
    );
  }

  const maxLen = options?.maxExpressionLength ?? DEFAULT_MAX_EXPRESSION_LENGTH;
  const maxTokens = options?.maxTokenCount ?? DEFAULT_MAX_TOKEN_COUNT;

  if (expression.length > maxLen) {
    throw new MathToolkitError(
      "MAX_EXPRESSION_LENGTH",
      `Expression length (${expression.length}) exceeds maximum allowed (${maxLen}).`,
    );
  }

  const trimmed = expression.trim();
  if (trimmed.length === 0) {
    throw new MathToolkitError(
      "INVALID_EXPRESSION",
      "Expression cannot be empty.",
    );
  }

  const tokens: Token[] = [];
  let i = 0;
  const len = expression.length;

  const pushToken = (token: Token) => {
    if (tokens.length >= maxTokens) {
      throw new MathToolkitError(
        "MAX_TOKEN_COUNT",
        `Token count exceeds maximum allowed (${maxTokens}).`,
        { position: token.position },
      );
    }
    tokens.push(token);
  };

  while (i < len) {
    const ch = expression[i]!;

    if (ch === " " || ch === "\t" || ch === "\n" || ch === "\r") {
      i++;
      continue;
    }

    if (isDigit(ch) || ch === ".") {
      const start = i;
      let hasDot = false;
      let hasDigits = false;

      while (i < len) {
        const cur = expression[i]!;
        if (isDigit(cur)) {
          hasDigits = true;
          i++;
        } else if (cur === ".") {
          if (hasDot) {
            throw new MathToolkitError(
              "INVALID_EXPRESSION",
              `Malformed number with multiple decimal points at position ${i}.`,
              { position: i },
            );
          }
          hasDot = true;
          i++;
        } else {
          break;
        }
      }

      if (!hasDigits) {
        throw new MathToolkitError(
          "INVALID_EXPRESSION",
          `Unexpected "." at position ${start}.`,
          { position: start },
        );
      }

      // Optional scientific notation exponent: e.g. 1.5e6, 2e-3, 1E+4
      if (i < len && (expression[i] === "e" || expression[i] === "E")) {
        const expPos = i;
        let lookahead = i + 1;
        if (
          lookahead < len &&
          (expression[lookahead] === "+" || expression[lookahead] === "-")
        ) {
          lookahead++;
        }
        if (lookahead < len && isDigit(expression[lookahead]!)) {
          i = lookahead;
          while (i < len && isDigit(expression[i]!)) {
            i++;
          }
        } else {
          throw new MathToolkitError(
            "INVALID_EXPRESSION",
            `Malformed scientific notation exponent at position ${expPos}.`,
            { position: expPos },
          );
        }
      }

      const rawNum = expression.slice(start, i);
      if (!Number.isFinite(Number(rawNum))) {
        throw new MathToolkitError(
          "NON_FINITE_NUMBER",
          `Numeric literal "${rawNum}" at position ${start} is not finite.`,
          { position: start },
        );
      }

      pushToken({ type: "number", value: rawNum, position: start });
      continue;
    }

    if (isIdentifierStart(ch)) {
      const start = i;
      while (i < len && isIdentifierPart(expression[i]!)) {
        i++;
      }
      pushToken({
        type: "identifier",
        value: expression.slice(start, i),
        position: start,
      });
      continue;
    }

    if (ch === "(") {
      pushToken({ type: "lparen", value: "(", position: i });
      i++;
      continue;
    }

    if (ch === ")") {
      pushToken({ type: "rparen", value: ")", position: i });
      i++;
      continue;
    }

    if (ch === ",") {
      pushToken({ type: "comma", value: ",", position: i });
      i++;
      continue;
    }

    if (isBinaryOperator(ch)) {
      pushToken({ type: "operator", value: ch, position: i });
      i++;
      continue;
    }

    throw new MathToolkitError(
      "UNSUPPORTED_OPERATOR",
      `Unsupported character or operator "${ch}" at position ${i}.`,
      { position: i },
    );
  }

  return tokens;
}
