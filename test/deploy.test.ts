// @vitest-environment node
// The Worker serves exactly what Vite builds (D-010).
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { resolve } from "node:path";
import { type ParseError, parse } from "jsonc-parser";
import { describe, expect, it } from "vitest";
import { root } from "./helpers/paths";

const jsonc = (path: string) => {
  const errors: ParseError[] = [];
  const out = parse(readFileSync(resolve(root, path), "utf8"), errors);
  if (errors.length) throw new Error(`${path}: invalid JSONC at offset ${errors[0]?.offset}`);
  return out;
};

describe("Worker config", () => {
  const cfg = jsonc("wrangler.jsonc");

  it("serves Vite's output directory as static assets", () => {
    expect(cfg.assets?.directory).toBe("./dist");
  });

  it("has no Worker script, so _headers applies to every response", () => {
    expect(cfg.main).toBeUndefined();
    expect(cfg.assets?.run_worker_first).toBeUndefined();
  });

  it("uses a compatibility date no later than the bundled workerd", () => {
    // A date after workerd's own makes deploys risky across time zones (PR #7 review).
    // workerd is wrangler's dependency, not hoisted, so resolve it from wrangler's location.
    const req = createRequire(resolve(root, "package.json"));
    const fromWrangler = createRequire(req.resolve("wrangler/package.json"));
    const workerd = JSON.parse(
      readFileSync(fromWrangler.resolve("workerd/package.json"), "utf8"),
    ).version.match(/^1\.(\d{4})(\d{2})(\d{2})\./);
    expect(workerd).not.toBeNull();
    expect(cfg.compatibility_date <= `${workerd[1]}-${workerd[2]}-${workerd[3]}`).toBe(true);
  });

  it("serves only on the custom domain: workers.dev and preview URLs closed (D-011)", () => {
    expect(cfg.workers_dev).toBe(false);
    expect(cfg.preview_urls).toBe(false);
  });

  it("targets the federal-budget Worker", () => {
    expect(cfg.name).toBe("federal-budget");
  });
});
