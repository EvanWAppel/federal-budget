import { defineConfig } from "vitest/config";

export default defineConfig({
  build: {
    // Keep light-dark() and other modern CSS intact through minification (T-U06).
    cssTarget: ["chrome123", "firefox120", "safari17.5"],
    // Lightning CSS's minifier reorders declarations and expands shorthands. The sheet is
    // 7.5 KB, so ship it as written and keep exact parity with legacy (T-U06).
    cssMinify: false,
    // Never inline assets as data: URIs; small font subsets would otherwise break the CSP's
    // font-src 'self' (G6).
    assetsInlineLimit: 0,
  },
  test: {
    include: ["test/**/*.test.ts"],
    environment: "jsdom",
  },
});
