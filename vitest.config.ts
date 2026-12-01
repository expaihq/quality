import path from "node:path";
import { defineConfig } from "vitest/config";

export default defineConfig({
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "./apps/explorer/src"),
      "@expaihq/quality-core/priority": path.resolve(
        __dirname,
        "./packages/core/src/quality-structure/priority.ts",
      ),
      "@expaihq/quality-core/assessment": path.resolve(
        __dirname,
        "./packages/core/src/quality-structure/assessment.ts",
      ),
      "@expaihq/quality-core": path.resolve(__dirname, "./packages/core/src"),
      "@expaihq/quality-map": path.resolve(__dirname, "./packages/quality-map/src"),
      "@expaihq/quality-tools": path.resolve(__dirname, "./packages/quality-tools/src/index.ts"),
      "@expaihq/quality-ui/styles.css": path.resolve(__dirname, "./packages/ui/src/styles.css"),
      "@expaihq/quality-ui": path.resolve(__dirname, "./packages/ui/src/index.ts"),
    },
  },
  test: {
    exclude: ["**/node_modules/**", "**/dist/**"],
    // Two projects instead of environmentMatchGlobs, which Vitest 4 removed. Every `.tsx` test lives
    // in packages/ui or apps/explorer and renders components, so it needs a DOM; `.ts` tests run in
    // node. `.tsx` must be matched under packages/** — without it the quality-ui component tests are
    // silently uncollected (they moved there from apps/explorer) and the suite still reports green.
    projects: [
      {
        extends: true,
        test: {
          name: "node",
          environment: "node",
          include: ["packages/**/*.test.ts", "tests/**/*.test.ts", "apps/**/*.test.ts"],
        },
      },
      {
        extends: true,
        test: {
          name: "dom",
          environment: "jsdom",
          include: ["packages/**/*.test.tsx", "apps/**/*.test.tsx"],
        },
      },
    ],
  },
});
