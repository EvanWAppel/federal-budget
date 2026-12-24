// @vitest-environment node
// Structural checks on the recorded goldens: each scenario reached the state it meant to.
import { readdirSync, readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";
import { root } from "../helpers/paths";
import { bootLegacy } from "./harness";
import { boxes, ranges, scenarios } from "./scenarios";

type Golden = {
  state: { v: Record<string, number>; goal: number };
  levers: Record<string, { effect: string }>;
  copied: string;
};
const load = (name: string): Golden =>
  JSON.parse(readFileSync(resolve(root, `test/golden/legacy/${name}.json`), "utf8"));

const page = bootLegacy();
const bound = (id: string, attr: "min" | "max" | "step") =>
  Number((page.document.getElementById(id) as HTMLInputElement)[attr]);
const zero = load("zero").state.v;

describe("recorded goldens", () => {
  it("has no orphans left by removed scenarios", () => {
    const expected = new Set([
      ...scenarios.map((s) => `${s.name}.json`),
      "_boot.json",
      "_tooltip-trace.json",
      "_copy-feedback.json",
    ]);
    const orphans = readdirSync(resolve(root, "test/golden/legacy")).filter(
      (f) => !expected.has(f),
    );
    expect(orphans).toEqual([]);
  });

  it("exist for every scenario", () => {
    for (const s of scenarios) expect(() => load(s.name), s.name).not.toThrow();
  });

  it.each(ranges)("%s min/max/nudge land exactly on the control's bounds", (id) => {
    expect(load(`${id}-min`).state.v[id]).toBe(bound(id, "min"));
    expect(load(`${id}-max`).state.v[id]).toBe(bound(id, "max"));
    expect(load(`${id}-nudge`).state.v[id]).toBeCloseTo((zero[id] ?? NaN) + bound(id, "step"), 9);
    // One step is too small to move the headline (trillions, 2 dp); the lever's own effect shows it.
    expect(load(`${id}-nudge`).levers[id]?.effect).not.toBe("");
    expect(load(`${id}-nudge`).copied).not.toBe(load("zero").copied);
  });

  it.each(boxes)("%s-on switches only that lever", (id) => {
    const v = load(`${id}-on`).state.v;
    expect(v[id]).toBe(1);
    expect({ ...v, [id]: 0 }).toEqual(zero);
  });

  it("presets differ from each other and from zero", () => {
    const heads = [0, 1, 2, 3, 4, 5].map((i) => JSON.stringify(load(`preset-${i}`).state.v));
    expect(new Set([...heads, JSON.stringify(zero)]).size).toBe(7);
  });

  it("saved plans are validated at boot", () => {
    expect(load("saved-valid").state).toMatchObject({
      goal: 963,
      v: { co: 28, b1: 3, fra: 1, fm: 2 },
    });
    expect(load("saved-out-of-range").state).toEqual({ goal: 0, v: zero });
    expect(load("saved-corrupt").state).toEqual({ goal: 0, v: zero });
    expect(load("saved-no-plan").state).toEqual({ goal: 963, v: zero });
    expect(load("saved-off-step").state.v).toMatchObject({ sr: 12.5, nd: -7 });
  });

  it("undo stops after 100 steps", () => {
    expect(load("undo-depth").state.v).toMatchObject({ nd: -1, md: 0 });
  });
});
