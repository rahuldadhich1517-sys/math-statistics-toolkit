# Changelog

All notable changes to this project will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [0.1.0] - 2026-12-02

### Added
- Initial release of `@rahul_dadhich15/math-statistics-toolkit` with zero runtime dependencies.
- `average-calculate`: `calculateAverage`, `calculateMean`, `calculateMedian`, `calculateMode`, `getAverageSummary`, `validateDataset` with Neumaier compensated summation.
- `percentage-calculate`: `calculatePercentage`, `percentageOf`, `calculatePercentageChange`, `calculatePercentageDifference`, `reversePercentage`, `calculatePercentageIncrease`, `calculatePercentageDecrease`, `getPercentageSummary`.
- `ratio-calculate`: `simplifyRatio`, `scaleRatio`, `solveProportion`, `parseRatio`, `isValidRatio`, `compareRatios`, `getRatioSummary` with exact BigInt rational reduction.
- `scientific-calculate`: `evaluateScientificExpression`, `parseScientificExpression`, `tokenizeExpression`, `getScientificConstants`, `getScientificFunctions`, `getScientificCalculatorOptions` using a pure-TypeScript Pratt parser (no `eval` or `new Function`).
- `standard-deviation`: `calculateVariance`, `calculateStandardDeviation`, `calculatePopulationVariance`, `calculateSampleVariance`, `calculatePopulationStandardDeviation`, `calculateSampleStandardDeviation`, `getStandardDeviationSummary` using Welford's online algorithm.
- `z-score`: `calculateZScore`, `calculateZScores`, `standardNormalCdf`, `standardNormalSurvival`, `calculateZScoreProbability`, `calculatePValue`, `getZScoreSummary` using Cody's rational Chebyshev `erfc` approximation.
- Standardized `MathToolkitError` and `isMathToolkitError` error handling across all utilities.
- Full ESM, CommonJS, and TypeScript declaration builds via `tsup` with root and 6 subpath exports.
