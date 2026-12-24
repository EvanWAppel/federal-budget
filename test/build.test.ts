import { mkdtempSync, readFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { build } from "vite";
import { describe, expect, it } from "vitest";
import { root } from "./helpers/paths";

describe("vite build", () => {
  it("emits index.html with the page title and a bundled script", async () => {
    const outDir = mkdtempSync(join(tmpdir(), "fb-build-"));
    await build({ root, logLevel: "silent", build: { outDir, emptyOutDir: true } });
    const html = readFileSync(join(outDir, "index.html"), "utf8");
    expect(html).toContain("<title>Balance the federal budget</title>");
    expect(html).toMatch(/<script type="module" crossorigin src="\/assets\/[^"]+\.js"><\/script>/);
  }, 30_000);
});
