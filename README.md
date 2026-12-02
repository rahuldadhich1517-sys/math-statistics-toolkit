# @rahul_dadhich15/math-statistics-toolkit

A production-ready, **zero-runtime-dependency** Math & Statistics toolkit for JavaScript and TypeScript, designed for browser-based applications (React, Vite, vanilla JS/TS) and Node.js. All calculations run locally with pure TypeScript — no backend, no network requests, no `eval()`, and no external math libraries.

## Features

- **Zero Runtime Dependencies**: Pure TypeScript, tree-shakeable ESM & CommonJS builds with full `.d.ts` declarations.
- **Browser-First & Framework-Independent**: No Node-only APIs, no DOM/React dependencies, no global mutable state.
- **Six Independently Importable Utilities**:
  1. `average-calculate` — Mean, median, mode, and dataset summaries with Neumaier compensated summation.
  2. `percentage-calculate` — Percentage, percentage change, percentage difference, and reverse percentage.
  3. `ratio-calculate` — Exact BigInt rational simplification, scaling, proportion solving, and comparison.
  4. `scientific-calculate` — Safe Pratt-parser expression evaluator (no `eval()` or `new Function()`).
  5. `standard-deviation` — Population & sample variance and standard deviation via Welford's online algorithm.
  6. `z-score` — Standard scores and normal distribution tail probabilities via Cody's rational `erfc` approximation.

## Installation

```bash
npm install @rahuldadhich1517-sys/math-statistics-toolkit
```

## Subpath Exports

Import from the root package or import individual utilities via subpath exports:

- `@rahuldadhich1517-sys/math-statistics-toolkit`
- `@rahuldadhich1517-sys/math-statistics-toolkit/average-calculate`
- `@rahuldadhich1517-sys/math-statistics-toolkit/percentage-calculate`
- `@rahuldadhich1517-sys/math-statistics-toolkit/ratio-calculate`
- `@rahuldadhich1517-sys/math-statistics-toolkit/scientific-calculate`
- `@rahuldadhich1517-sys/math-statistics-toolkit/standard-deviation`
- `@rahuldadhich1517-sys/math-statistics-toolkit/z-score`

---

## 1. `average-calculate`

Computes mean, median, mode, and summary statistics without mutating the input dataset.

```ts
import {
  calculateAverage,
  calculateMean,
  calculateMedian,
  calculateMode,
  getAverageSummary,
  validateDataset,
} from "@rahuldadhich1517-sys/math-statistics-toolkit/average-calculate";

calculateAverage([2, 4, 4, 6, 8]);
// {
//   count: 5,
//   sum: 24,
//   mean: 4.8,
//   median: 4,
//   modes: [4],
//   min: 2,
//   max: 8,
//   range: 6
// }
```

### Definitions & Behavior
- **Mean**: Arithmetic mean $\bar{x} = \frac{1}{n}\sum_{i=1}^n x_i$, computed using Neumaier's improved Kahan-Babuška compensated summation to reduce floating-point accumulation errors without sorting.
- **Median**: Middle value of the sorted copy (for odd $n$) or arithmetic mean of the two middle values (for even $n$).
- **Mode**: Frequency-based. When no value repeats (max frequency is `1`), `modes` is `[]` and `hasMode` is `false`. When multiple values tie for the highest frequency (`> 1`), all tied values are returned sorted ascending (`isMultimodal: true`).
- **Validation**: Rejects empty datasets (`EMPTY_DATASET`), `NaN`/`Infinity` (`NON_FINITE_NUMBER`), and non-numeric entries (`INVALID_INPUT`).

---

## 2. `percentage-calculate`

Solves percentage, percentage change, percentage difference, and reverse-percentage problems.

```ts
import {
  calculatePercentage,
  percentageOf,
  calculatePercentageChange,
  calculatePercentageDifference,
  reversePercentage,
  calculatePercentageIncrease,
  calculatePercentageDecrease,
  getPercentageSummary,
} from "@rahuldadhich1517-sys/math-statistics-toolkit/percentage-calculate";

percentageOf(20, 500); // 100
calculatePercentageChange(100, 125); // 25
reversePercentage(80, 20); // 400
reversePercentage(80, 20, { mode: "decrease" }); // 100 (original price before 20% discount)
```

### Formulas
- **Percentage of value**: $\frac{p}{100} \times \text{total}$
- **Part-to-whole**: $\frac{\text{part}}{\text{whole}} \times 100$ (throws `ZERO_DENOMINATOR` when `whole === 0`)
- **Percentage change**: $\frac{\text{new} - \text{old}}{|\text{old}|} \times 100$ (throws `ZERO_DENOMINATOR` when `old === 0`)
- **Percentage difference**: $\frac{|a - b|}{(|a| + |b|) / 2} \times 100$ (throws `ZERO_DENOMINATOR` when both are `0`)
- **Reverse percentage**:
  - `mode: "part"` (default): $\frac{\text{value}}{p / 100}$
  - `mode: "increase"`: $\frac{\text{value}}{1 + p / 100}$
  - `mode: "decrease"`: $\frac{\text{value}}{1 - p / 100}$
- **Percentage increase / decrease**: $\text{base} \pm \frac{\text{base} \times p}{100}$
- **Percentage-point difference**: Arithmetic difference `newValue - oldValue` (returned as `percentagePoints` in `getPercentageSummary`).

---

## 3. `ratio-calculate`

Simplifies, scales, parses, compares, and solves ratios and proportions using exact `BigInt` rational arithmetic.

```ts
import {
  simplifyRatio,
  scaleRatio,
  solveProportion,
  parseRatio,
  isValidRatio,
  compareRatios,
  getRatioSummary,
} from "@rahuldadhich1517-sys/math-statistics-toolkit/ratio-calculate";

simplifyRatio([12, 18]); // [2, 3]
simplifyRatio([10, 20, 30]); // [1, 2, 3]
simplifyRatio([1.5, 2.25]); // [2, 3]
scaleRatio([2, 3], 5); // [10, 15]
scaleRatio([2, 3], { targetTotal: 100 }); // [40, 60]
solveProportion(2, 4, null, 6).value; // 3
```

### Conventions
- **Decimal & Integer Simplification**: Every term is converted into an exact `BigInt` fraction, scaled by the LCM of denominators, and reduced by the GCD of all terms. Results exceeding `Number.MAX_SAFE_INTEGER` throw `UNSAFE_INTEGER`.
- **Canonical Sign Normalization**: The first non-zero term is normalized to be positive (e.g., `[-4, -6]` simplifies to `[2, 3]`, and `[-4, 6]` simplifies to `[2, -3]`).
- **Zero Terms**: Ratios where every term is `0` are rejected (`INVALID_RATIO`). Individual zero terms (e.g., `[0, 5]`) are preserved (`[0, 1]`).

---

## 4. `scientific-calculate`

Safely tokenizes, parses, and evaluates mathematical expressions using a pure-TypeScript **Pratt parser** (never `eval()` or `new Function()`).

```ts
import {
  evaluateScientificExpression,
  parseScientificExpression,
  tokenizeExpression,
  getScientificConstants,
  getScientificFunctions,
  getScientificCalculatorOptions,
} from "@rahuldadhich1517-sys/math-statistics-toolkit/scientific-calculate";

evaluateScientificExpression("-2^2 + sqrt(16)"); // { expression: "-2^2 + sqrt(16)", value: 0, angleMode: "radians", isFinite: true }
evaluateScientificExpression("sin(30)", { angleMode: "degrees" }).value; // 0.5
```

### Operator Precedence (Highest to Lowest)
1. Parentheses `(...)` and function calls `fn(...)`
2. Exponentiation `^` (**right-associative**, precedence `40`): `2^3^2` = `512`
3. Unary `+` and `-` (precedence `30`): `-2^2` = `-4`, while `(-2)^2` = `4`
4. Multiplication `*`, Division `/`, Modulo `%` (left-associative, precedence `20`)
5. Addition `+`, Subtraction `-` (left-associative, precedence `10`)

### Supported Functions
- **Roots & Rounding**: `sqrt(x)`, `cbrt(x)`, `abs(x)`, `floor(x)`, `ceil(x)`, `round(x)`
- **Exponential & Logarithmic**: `exp(x)`, `ln(x)` (base $e$), `log(x)` (base $10$), `log10(x)` (base $10$)
- **Trigonometric (respect `angleMode`)**: `sin(x)`, `cos(x)`, `tan(x)`, `asin(x)`, `acos(x)`, `atan(x)`
- **Hyperbolic**: `sinh(x)`, `cosh(x)`, `tanh(x)`
- **Multi-arg & Discrete**: `min(...)`, `max(...)`, `pow(x, y)`, `factorial(x)` ($0 \le x \le 170$)

### Supported Constants
- `pi` ($\pi$), `e` ($e$), `tau` ($2\pi$), `sqrt2` ($\sqrt{2}$), `ln2` ($\ln 2$), `ln10` ($\ln 10$), `log2e` ($\log_2 e$), `log10e` ($\log_{10} e$)

### Safety Limits
- `maxExpressionLength` (default `2000`)
- `maxTokenCount` (default `500`)
- `maxNestingDepth` (default `64`)
- Rejects property access, assignment, semicolons, quotes, and unknown identifiers.

> **Note on functional overlap**: If used alongside `@rahuldadhich1517-sys/math-calculator-toolkit`, this package intentionally provides its own standalone `scientific-calculate` module so `@rahuldadhich1517-sys/math-statistics-toolkit` remains 100% independently installable with zero runtime dependencies.

---

## 5. `standard-deviation`

Computes population and sample variance and standard deviation using **Welford's single-pass online algorithm** to avoid catastrophic cancellation.

```ts
import {
  calculateVariance,
  calculateStandardDeviation,
  calculatePopulationVariance,
  calculateSampleVariance,
  calculatePopulationStandardDeviation,
  calculateSampleStandardDeviation,
  getStandardDeviationSummary,
} from "@rahuldadhich1517-sys/math-statistics-toolkit/standard-deviation";

calculateStandardDeviation([2, 4, 4, 4, 5, 5, 7, 9], { type: "population" });
// { mean: 5, variance: 4, standardDeviation: 2, type: "population", count: 8 }
```

### Formulas
- **Population Variance**: $\sigma^2 = \frac{1}{N}\sum_{i=1}^N (x_i - \mu)^2$ (requires $N \ge 1$)
- **Sample Variance**: $s^2 = \frac{1}{N-1}\sum_{i=1}^N (x_i - \bar{x})^2$ (requires $N \ge 2$; throws `INSUFFICIENT_SAMPLE_SIZE` for $N < 2$)

---

## 6. `z-score`

Computes Z-scores and standard normal distribution probabilities $N(0, 1)$.

```ts
import {
  calculateZScore,
  calculateZScores,
  standardNormalCdf,
  standardNormalSurvival,
  calculateZScoreProbability,
  calculatePValue,
  getZScoreSummary,
} from "@rahuldadhich1517-sys/math-statistics-toolkit/z-score";

calculateZScore(85, 75, 5); // 2
calculateZScoreProbability(1.96, { tail: "two-sided" });
// { zScore: 1.96, leftTail: 0.975..., rightTail: 0.02499..., twoSided: 0.04999..., tail: "two-sided", pValue: 0.04999... }
```

### Formula & Numerical Implementation
- **Z-score**: $z = \frac{x - \mu}{\sigma}$ (requires $\sigma > 0$; throws `INVALID_STANDARD_DEVIATION` otherwise).
- **Normal CDF & Tail Probabilities**: Uses Cody's rational Chebyshev approximation for $\text{erfc}(x)$ (ACM Algorithm 715), achieving ~15 significant digits of IEEE-754 double precision. Upper-tail probabilities for $z \ge 0$ are computed directly via $\frac{1}{2}\text{erfc}(z / \sqrt{2})$ rather than $1 - \Phi(z)$ to prevent catastrophic cancellation in extreme tails.
- **Assumptions**: Probabilities assume a standard normal distribution $N(0, 1)$. A p-value measures compatibility with a statistical model and does not prove causation or practical significance.

---

## Numerical Precision & Limitations

- Calculations use standard IEEE-754 double-precision (`Number`) and do not claim arbitrary precision.
- Intermediate values are not rounded; optional `{ precision, roundingMode }` (`"half-up" | "half-even" | "floor" | "ceil"`) may be passed to format or round outputs.
- Exact `BigInt` arithmetic is used internally for rational ratio simplification and checked against `Number.MAX_SAFE_INTEGER`.
- Extreme normal distribution tails ($|z| > 38$) underflow IEEE-754 double precision to `0`.

## Error Handling

All utilities throw `MathToolkitError` (checkable via `isMathToolkitError(err)`) with a standardized `code` (e.g., `EMPTY_DATASET`, `NON_FINITE_NUMBER`, `DIVISION_BY_ZERO`, `ZERO_DENOMINATOR`, `INVALID_RATIO`, `UNSAFE_INTEGER`, `INVALID_EXPRESSION`, `UNKNOWN_FUNCTION`, `INVALID_STANDARD_DEVIATION`, `INSUFFICIENT_SAMPLE_SIZE`) and optional character `position` for expression errors.

## Scripts

```bash
npm run typecheck      # Strict TypeScript check
npm run lint           # ESLint
npm test               # Run Vitest unit & integration tests
npm run test:coverage  # Run tests with V8 coverage thresholds
npm run build          # Build ESM, CJS, and .d.ts with tsup
npm run test:smoke     # Verify built dist ESM & CJS bundles
npm run test:consumer  # Pack tarball and verify clean consumer install (ESM, CJS, TS)
```

## Publishing

```bash
npm run typecheck && npm run lint && npm run test:coverage && npm run build && npm run test:consumer
npm publish --access public
```

## License

MIT © Rahul Dadhich
