// @vitest-environment node
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";
import { root } from "./helpers/paths";

const read = (p: string) => readFileSync(resolve(root, p), "utf8");

describe("CI workflow", () => {
  it("pins the same pnpm the lockfile resolved", () => {
    const lock = read("pnpm-lock.yaml").match(/'@pnpm\/exe':\s+specifier: \S+\s+version: (\S+)/);
    const ci = read(".github/workflows/ci.yml").match(/^\s+version: (\S+)$/m);
    expect(ci?.[1]).toBe(lock?.[1]);
  });

  it("pins every action to a full commit SHA", () => {
    const uses = [...read(".github/workflows/ci.yml").matchAll(/uses: (\S+)/g)].map((m) => m[1]);
    expect(uses.length).toBeGreaterThan(0);
    for (const u of uses) expect(u).toMatch(/@[0-9a-f]{40}$/);
  });
});
