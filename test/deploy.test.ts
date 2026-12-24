// @vitest-environment node
// The Worker serves exactly what Vite builds (D-010).
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";
import { root } from "./helpers/paths";

const jsonc = (path: string) =>
  JSON.parse(
    readFileSync(resolve(root, path), "utf8")
      .split("\n")
      .filter((line) => !line.trimStart().startsWith("//"))
      .join("\n"),
  );

describe("Worker config", () => {
  const cfg = jsonc("wrangler.jsonc");

  it("serves Vite's output directory as static assets", () => {
    expect(cfg.assets?.directory).toBe("./dist");
  });

  it("has no Worker script, so _headers applies to every response", () => {
    expect(cfg.main).toBeUndefined();
    expect(cfg.assets?.run_worker_first).toBeUndefined();
  });

  it("targets the federal-budget Worker", () => {
    expect(cfg.name).toBe("federal-budget");
  });
});
