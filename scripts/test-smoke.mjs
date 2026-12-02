import assert from "node:assert/strict";
import { createRequire } from "node:module";

const require = createRequire(import.meta.url);

// 1. ESM root & subpath imports
const rootEsm = await import("../dist/index.js");
const avgEsm = await import("../dist/average-calculate/index.js");
const pctEsm = await import("../dist/percentage-calculate/index.js");
const ratioEsm = await import("../dist/ratio-calculate/index.js");
const sciEsm = await import("../dist/scientific-calculate/index.js");
const sdEsm = await import("../dist/standard-deviation/index.js");
const zEsm = await import("../dist/z-score/index.js");

assert.equal(rootEsm.calculateAverage([2, 4, 4, 6, 8]).mean, 4.8);
assert.equal(avgEsm.calculateMean([2, 4, 6]), 4);
assert.equal(pctEsm.percentageOf(20, 500), 100);
assert.deepEqual(ratioEsm.simplifyRatio([12, 18]), [2, 3]);
assert.equal(sciEsm.evaluateScientificExpression("-2^2 + sqrt(16)").value, 0);
assert.equal(sdEsm.calculateStandardDeviation([2, 4, 4, 4, 5, 5, 7, 9], { type: "population" }).standardDeviation, 2);
assert.ok(Math.abs(zEsm.calculateZScoreProbability(1.96, { tail: "two-sided" }).twoSided - 0.05) < 1e-4);

// 2. CJS root & subpath requires
const rootCjs = require("../dist/index.cjs");
const sciCjs = require("../dist/scientific-calculate/index.cjs");
assert.equal(rootCjs.reversePercentage(80, 20), 400);
assert.equal(sciCjs.evaluateScientificExpression("sin(30)", { angleMode: "degrees" }).value.toFixed(6), "0.500000");

console.log("Smoke test passed: ESM and CJS dist bundles verified.");
