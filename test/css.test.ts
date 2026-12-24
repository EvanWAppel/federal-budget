// @vitest-environment node
// The built stylesheet keeps every legacy rule, dark mode and all (T-U06).
import { mkdtempSync, readdirSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { build } from "vite";
import { describe, expect, it } from "vitest";
import { legacyPath, root } from "./helpers/paths";

const squash = (css: string) => css.replace(/\/\*[\s\S]*?\*\//g, "").replace(/\s+/g, "");

describe("CSS parity", () => {
  it("built CSS is the legacy stylesheet, rule for rule", async () => {
    const outDir = mkdtempSync(join(tmpdir(), "fb-css-"));
    try {
      await build({ root, logLevel: "silent", build: { outDir, emptyOutDir: true } });
      const assets = join(outDir, "assets");
      const cssFile = readdirSync(assets).find((f) => f.endsWith(".css"));
      expect(cssFile).toBeDefined();
      const built = readFileSync(join(assets, cssFile ?? ""), "utf8");
      const legacy = readFileSync(legacyPath, "utf8");
      const legacyCss = legacy.slice(legacy.indexOf("<style>") + 7, legacy.indexOf("</style>"));
      // The bundle also carries the self-hosted font's @font-face rules (G6). Strip exactly
      // those, and what's left must be legacy's sheet, nothing more or less.
      const fontFaces = built.match(/@font-face\s*{[^}]*}/g) ?? [];
      expect(fontFaces.every((f) => /font-family:\s*['"]?Manrope/.test(f))).toBe(true);
      expect(squash(built.replace(/@font-face\s*{[^}]*}/g, ""))).toBe(squash(legacyCss));
      expect(built).toContain("light-dark(");
      expect(built).toContain("prefers-reduced-motion");
      expect(built).toContain("pointer:coarse");
    } finally {
      rmSync(outDir, { recursive: true, force: true });
    }
  }, 30_000);
});
