import {
  MathToolkitError,
  assertFiniteResult,
  safeDivide,
  applyPrecision,
  formatNumber,
  type PrecisionOptions,
} from "../shared";
import { resolveScientificConstant } from "./constants";
import {
  evaluateScientificFunction,
  type AngleMode,
} from "./functions";
import {
  BINARY_OPERATORS,
  UNARY_PRECEDENCE,
  type BinaryOperatorSymbol,
  type UnaryOperatorSymbol,
} from "./operators";
import {
  DEFAULT_MAX_EXPRESSION_LENGTH,
  DEFAULT_MAX_TOKEN_COUNT,
  tokenizeExpression,
  type Token,
} from "./tokenizer";

export const DEFAULT_MAX_NESTING_DEPTH = 64;

export interface ScientificCalculatorOptions extends PrecisionOptions {
  angleMode?: AngleMode;
  maxExpressionLength?: number;
  maxTokenCount?: number;
  maxNestingDepth?: number;
}

export interface ScientificEvaluationResult {
  expression: string;
  value: number;
  angleMode: AngleMode;
  isFinite: boolean;
  formatted?: string;
}

export type ExpressionAstNode =
  | { type: "number"; value: number; position: number }
  | { type: "constant"; name: string; position: number }
  | {
      type: "unary";
      operator: UnaryOperatorSymbol;
      operand: ExpressionAstNode;
      position: number;
    }
  | {
      type: "binary";
      operator: BinaryOperatorSymbol;
      left: ExpressionAstNode;
      right: ExpressionAstNode;
      position: number;
    }
  | {
      type: "call";
      callee: string;
      args: ExpressionAstNode[];
      position: number;
    };

class PrattParser {
  private readonly tokens: Token[];
  private readonly maxDepth: number;
  private index = 0;
  private depth = 0;

  constructor(tokens: Token[], maxDepth: number) {
    this.tokens = tokens;
    this.maxDepth = maxDepth;
  }

  private peek(): Token | undefined {
    return this.tokens[this.index];
  }

  private consume(): Token {
    const tok = this.tokens[this.index];
    if (!tok) {
      throw new MathToolkitError(
        "INVALID_EXPRESSION",
        "Unexpected end of expression.",
      );
    }
    this.index++;
    return tok;
  }

  private enterDepth(position: number): void {
    this.depth++;
    if (this.depth > this.maxDepth) {
      throw new MathToolkitError(
        "MAX_NESTING_DEPTH",
        `Expression nesting depth exceeds maximum allowed (${this.maxDepth}).`,
        { position },
      );
    }
  }

  private exitDepth(): void {
    this.depth--;
  }

  public parse(): ExpressionAstNode {
    const expr = this.parseExpression(0);
    if (this.index < this.tokens.length) {
      const extra = this.tokens[this.index]!;
      throw new MathToolkitError(
        "INVALID_EXPRESSION",
        `Unexpected token "${extra.value}" at position ${extra.position}.`,
        { position: extra.position },
      );
    }
    return expr;
  }

  private parseExpression(minPrecedence: number): ExpressionAstNode {
    let left = this.parsePrefix();

    while (true) {
      const next = this.peek();
      if (!next || next.type !== "operator") {
        break;
      }

      const op = next.value as BinaryOperatorSymbol;
      const def = BINARY_OPERATORS[op];
      if (!def || def.precedence < minPrecedence) {
        break;
      }

      this.consume();
      const nextMinPrec =
        def.associativity === "right" ? def.precedence : def.precedence + 1;
      const right = this.parseExpression(nextMinPrec);

      left = {
        type: "binary",
        operator: op,
        left,
        right,
        position: next.position,
      };
    }

    return left;
  }

  private parsePrefix(): ExpressionAstNode {
    const token = this.peek();
    if (!token) {
      throw new MathToolkitError(
        "INVALID_EXPRESSION",
        "Unexpected end of expression.",
      );
    }

    if (token.type === "number") {
      this.consume();
      return {
        type: "number",
        value: Number(token.value),
        position: token.position,
      };
    }

    if (token.type === "operator" && (token.value === "+" || token.value === "-")) {
      this.consume();
      this.enterDepth(token.position);
      const operand = this.parseExpression(UNARY_PRECEDENCE);
      this.exitDepth();
      return {
        type: "unary",
        operator: token.value,
        operand,
        position: token.position,
      };
    }

    if (token.type === "lparen") {
      this.consume();
      this.enterDepth(token.position);
      const inner = this.parseExpression(0);
      this.exitDepth();

      const closing = this.peek();
      if (!closing || closing.type !== "rparen") {
        throw new MathToolkitError(
          "INVALID_EXPRESSION",
          `Missing closing parenthesis for "(" at position ${token.position}.`,
          { position: token.position },
        );
      }
      this.consume();
      return inner;
    }

    if (token.type === "identifier") {
      this.consume();
      const next = this.peek();

      if (next && next.type === "lparen") {
        // Function call
        this.consume();
        this.enterDepth(next.position);
        const args: ExpressionAstNode[] = [];

        if (this.peek()?.type === "rparen") {
          throw new MathToolkitError(
            "INVALID_INPUT",
            `Function "${token.value}" requires at least one argument at position ${token.position}.`,
            { position: token.position },
          );
        }

        while (true) {
          args.push(this.parseExpression(0));
          const sep = this.peek();
          if (sep && sep.type === "comma") {
            this.consume();
            continue;
          }
          if (sep && sep.type === "rparen") {
            this.consume();
            break;
          }
          throw new MathToolkitError(
            "INVALID_EXPRESSION",
            `Expected "," or ")" in call to "${token.value}" at position ${sep?.position ?? token.position}.`,
            { position: sep?.position ?? token.position },
          );
        }

        this.exitDepth();
        return {
          type: "call",
          callee: token.value,
          args,
          position: token.position,
        };
      }

      // Constant reference
      if (resolveScientificConstant(token.value) === undefined) {
        throw new MathToolkitError(
          "UNKNOWN_CONSTANT",
          `Unknown constant or identifier "${token.value}" at position ${token.position}.`,
          { position: token.position },
        );
      }

      return {
        type: "constant",
        name: token.value,
        position: token.position,
      };
    }

    throw new MathToolkitError(
      "INVALID_EXPRESSION",
      `Unexpected token "${token.value}" at position ${token.position}.`,
      { position: token.position },
    );
  }
}

function validateAngleMode(angleMode: unknown): AngleMode {
  if (angleMode === undefined) {
    return "radians";
  }
  if (angleMode !== "radians" && angleMode !== "degrees") {
    throw new MathToolkitError(
      "INVALID_ANGLE_MODE",
      `Invalid angleMode "${String(angleMode)}". Expected "radians" or "degrees".`,
    );
  }
  return angleMode;
}

function evaluateAst(node: ExpressionAstNode, angleMode: AngleMode): number {
  switch (node.type) {
    case "number":
      return node.value;

    case "constant": {
      const value = resolveScientificConstant(node.name);
      if (value === undefined) {
        throw new MathToolkitError(
          "UNKNOWN_CONSTANT",
          `Unknown constant "${node.name}" at position ${node.position}.`,
          { position: node.position },
        );
      }
      return value;
    }

    case "unary": {
      const operand = evaluateAst(node.operand, angleMode);
      return node.operator === "-" ? (operand === 0 ? 0 : -operand) : operand;
    }

    case "binary": {
      const left = evaluateAst(node.left, angleMode);
      const right = evaluateAst(node.right, angleMode);

      switch (node.operator) {
        case "+":
          return assertFiniteResult(left + right, "addition");
        case "-":
          return assertFiniteResult(left - right, "subtraction");
        case "*":
          return assertFiniteResult(left * right, "multiplication");
        case "/":
          return safeDivide(left, right, "expression division");
        case "%":
          if (right === 0) {
            throw new MathToolkitError(
              "DIVISION_BY_ZERO",
              "Modulo by zero in expression.",
              { position: node.position },
            );
          }
          return assertFiniteResult(left % right, "modulo");
        case "^": {
          const powered = Math.pow(left, right);
          if (!Number.isFinite(powered)) {
            throw new MathToolkitError(
              "NON_FINITE_RESULT",
              `Invalid exponentiation (${left} ^ ${right}) at position ${node.position}.`,
              { position: node.position },
            );
          }
          return Object.is(powered, -0) ? 0 : powered;
        }
      }
      break;
    }

    case "call": {
      const evaluatedArgs = node.args.map((arg) => evaluateAst(arg, angleMode));
      return evaluateScientificFunction(
        node.callee,
        evaluatedArgs,
        angleMode,
        node.position,
      );
    }
  }
}

/**
 * Tokenizes and parses a mathematical expression into an AST without executing it.
 */
export function parseScientificExpression(
  expression: string,
  options?: ScientificCalculatorOptions,
): ExpressionAstNode {
  validateAngleMode(options?.angleMode);
  const tokens = tokenizeExpression(expression, {
    maxExpressionLength: options?.maxExpressionLength,
    maxTokenCount: options?.maxTokenCount,
  });
  const maxDepth = options?.maxNestingDepth ?? DEFAULT_MAX_NESTING_DEPTH;
  const parser = new PrattParser(tokens, maxDepth);
  return parser.parse();
}

/**
 * Safely tokenizes, parses, and evaluates a mathematical expression in pure TypeScript.
 * Never uses `eval`, `new Function`, or any dynamic code execution.
 */
export function evaluateScientificExpression(
  expression: string,
  options?: ScientificCalculatorOptions,
): ScientificEvaluationResult {
  const angleMode = validateAngleMode(options?.angleMode);
  const ast = parseScientificExpression(expression, options);
  const rawValue = evaluateAst(ast, angleMode);
  const finalValue = applyPrecision(rawValue, options);

  const result: ScientificEvaluationResult = {
    expression,
    value: finalValue,
    angleMode,
    isFinite: Number.isFinite(finalValue),
  };

  if (options?.precision !== undefined) {
    result.formatted = formatNumber(rawValue, options);
  }

  return result;
}

/**
 * Returns default parser and evaluator configuration limits.
 */
export function getScientificCalculatorOptions(): Required<
  Pick<
    ScientificCalculatorOptions,
    "angleMode" | "maxExpressionLength" | "maxTokenCount" | "maxNestingDepth"
  >
> {
  return {
    angleMode: "radians",
    maxExpressionLength: DEFAULT_MAX_EXPRESSION_LENGTH,
    maxTokenCount: DEFAULT_MAX_TOKEN_COUNT,
    maxNestingDepth: DEFAULT_MAX_NESTING_DEPTH,
  };
}
