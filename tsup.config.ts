import { defineConfig } from "tsup";

export default defineConfig({
  entry: {
    index: "src/index.ts",
    "average-calculate/index": "src/average-calculate/index.ts",
    "percentage-calculate/index": "src/percentage-calculate/index.ts",
    "ratio-calculate/index": "src/ratio-calculate/index.ts",
    "scientific-calculate/index": "src/scientific-calculate/index.ts",
    "standard-deviation/index": "src/standard-deviation/index.ts",
    "z-score/index": "src/z-score/index.ts",
  },
  format: ["esm", "cjs"],
  dts: true,
  clean: true,
  sourcemap: true,
  splitting: false,
  treeshake: true,
  target: "es2022",
  outDir: "dist",
});
