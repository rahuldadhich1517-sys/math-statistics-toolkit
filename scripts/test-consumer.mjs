import assert from "node:assert/strict";
import { execSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";

const pkgRoot = process.cwd();
const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), "math-stats-consumer-"));

try {
  // Pack tarball from package root into tmpDir
  const tgzName = execSync(`npm pack --pack-destination "${tmpDir}"`, {
    cwd: pkgRoot,
    encoding: "utf8",
  }).trim().split(/\r?\n/).pop();

  const tgzPath = path.join(tmpDir, tgzName);
  assert.ok(fs.existsSync(tgzPath), `Tarball not found at ${tgzPath}`);

  const consumerDir = path.join(tmpDir, "consumer");
  fs.mkdirSync(consumerDir, { recursive: true });

  fs.writeFileSync(
    path.join(consumerDir, "package.json"),
    JSON.stringify(
      {
        name: "consumer-verification",
        version: "1.0.0",
        private: true,
        type: "module",
      },
      null,
      2,
    ),
  );

  execSync(`npm install "${tgzPath}"`, {
    cwd: consumerDir,
    stdio: "inherit",
  });

  // ESM test (root + all 6 subpaths)
  const esmScript = `
    import assert from "node:assert/strict";
    import {
      calculateAverage,
      percentageOf,
      simplifyRatio,
      evaluateScientificExpression,
      calculateStandardDeviation,
      calculateZScoreProbability
    } from "@rahul_dadhich15/math-statistics-toolkit";
    import { calculateMean } from "@rahul_dadhich15/math-statistics-toolkit/average-calculate";
    import { reversePercentage } from "@rahul_dadhich15/math-statistics-toolkit/percentage-calculate";
    import { scaleRatio } from "@rahul_dadhich15/math-statistics-toolkit/ratio-calculate";
    import { tokenizeExpression } from "@rahul_dadhich15/math-statistics-toolkit/scientific-calculate";
    import { calculateSampleVariance } from "@rahul_dadhich15/math-statistics-toolkit/standard-deviation";
    import { standardNormalCdf } from "@rahul_dadhich15/math-statistics-toolkit/z-score";

    assert.equal(calculateAverage([2, 4, 4, 6, 8]).mean, 4.8);
    assert.equal(calculateMean([10, 20, 30]), 20);
    assert.equal(percentageOf(20, 500), 100);
    assert.equal(reversePercentage(80, 20), 400);
    assert.deepEqual(simplifyRatio([12, 18]), [2, 3]);
    assert.deepEqual(scaleRatio([2, 3], 5), [10, 15]);
    assert.equal(evaluateScientificExpression("2^3^2").value, 512);
    assert.ok(tokenizeExpression("1 + 2").length === 3);
    assert.equal(calculateStandardDeviation([2, 4, 4, 4, 5, 5, 7, 9], { type: "population" }).standardDeviation, 2);
    assert.equal(calculateSampleVariance([1, 2, 3]), 1);
    assert.equal(standardNormalCdf(0), 0.5);
    assert.ok(Math.abs(calculateZScoreProbability(1.96, { tail: "two-sided" }).twoSided - 0.05) < 1e-4);
    console.log("Consumer ESM check passed.");
  `;
  fs.writeFileSync(path.join(consumerDir, "verify.mjs"), esmScript);
  execSync("node verify.mjs", { cwd: consumerDir, stdio: "inherit" });

  // CJS test (root + all 6 subpaths)
  const cjsScript = `
    const assert = require("node:assert/strict");
    const root = require("@rahul_dadhich15/math-statistics-toolkit");
    const avg = require("@rahul_dadhich15/math-statistics-toolkit/average-calculate");
    const pct = require("@rahul_dadhich15/math-statistics-toolkit/percentage-calculate");
    const ratio = require("@rahul_dadhich15/math-statistics-toolkit/ratio-calculate");
    const sci = require("@rahul_dadhich15/math-statistics-toolkit/scientific-calculate");
    const sd = require("@rahul_dadhich15/math-statistics-toolkit/standard-deviation");
    const zs = require("@rahul_dadhich15/math-statistics-toolkit/z-score");

    assert.equal(root.calculateMean([1, 2, 3]), 2);
    assert.equal(avg.calculateMedian([3, 1, 2]), 2);
    assert.equal(pct.calculatePercentageChange(100, 125), 25);
    assert.deepEqual(ratio.simplifyRatio([10, 20, 30]), [1, 2, 3]);
    assert.equal(sci.evaluateScientificExpression("-2^2").value, -4);
    assert.equal(sd.calculatePopulationStandardDeviation([5, 5, 5]), 0);
    assert.equal(zs.calculateZScore(85, 75, 5), 2);
    console.log("Consumer CJS check passed.");
  `;
  fs.writeFileSync(path.join(consumerDir, "verify.cjs"), cjsScript);
  execSync("node verify.cjs", { cwd: consumerDir, stdio: "inherit" });

  // TypeScript declarations check
  const tscBin = path.join(pkgRoot, "node_modules", ".bin", process.platform === "win32" ? "tsc.cmd" : "tsc");
  const tsCheckFile = `
    import { calculateAverage, evaluateScientificExpression, type AverageResult } from "@rahul_dadhich15/math-statistics-toolkit";
    import { calculateMean } from "@rahul_dadhich15/math-statistics-toolkit/average-calculate";
    import { percentageOf } from "@rahul_dadhich15/math-statistics-toolkit/percentage-calculate";
    import { simplifyRatio } from "@rahul_dadhich15/math-statistics-toolkit/ratio-calculate";
    import { parseScientificExpression } from "@rahul_dadhich15/math-statistics-toolkit/scientific-calculate";
    import { calculateVariance } from "@rahul_dadhich15/math-statistics-toolkit/standard-deviation";
    import { standardNormalCdf } from "@rahul_dadhich15/math-statistics-toolkit/z-score";

    const avg: AverageResult = calculateAverage([1, 2, 3]);
    const mean: number = calculateMean([1, 2, 3]);
    const pct: number = percentageOf(10, 100);
    const r: number[] = simplifyRatio([2, 4]);
    const ast = parseScientificExpression("1 + 2");
    const sci = evaluateScientificExpression("pi");
    const v: number = calculateVariance([1, 2, 3]);
    const cdf: number = standardNormalCdf(0);
    console.log({ avg, mean, pct, r, ast, sci, v, cdf });
  `;
  fs.writeFileSync(path.join(consumerDir, "verify.ts"), tsCheckFile);
  execSync(`"${tscBin}" --noEmit --strict --module NodeNext --moduleResolution NodeNext --target ES2022 verify.ts`, {
    cwd: consumerDir,
    stdio: "inherit",
  });
  console.log("Consumer TypeScript declaration check passed.");
} finally {
  fs.rmSync(tmpDir, { recursive: true, force: true });
}
