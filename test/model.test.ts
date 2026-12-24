import { describe, expect, it } from "vitest";
import { levers } from "../src/data/levers";
import { boot, reduce, view, zero } from "../src/model";

describe("boot", () => {
  it("rejects a non-integer option index (D-008) but keeps the rest of the plan", () => {
    const s = boot(JSON.stringify({ v: { fm: 1.5, co: 28 }, goal: 963 }));
    expect(s.v.fm).toBe(0);
    expect(s.v.co).toBe(28);
    expect(s.goal).toBe(963);
  });

  it("ignores legacy-format plans' extra keys (D-005: no migration)", () => {
    const s = boot(JSON.stringify({ v: { it: 3, tp: 1, co: 25 } }));
    expect(s.v).toEqual({ ...zero(), co: 25 });
  });

  it("falls back to current law when the saved plan is not an object (D-009)", () => {
    for (const v of [5, "abc", true]) {
      const s = boot(JSON.stringify({ v, goal: 963 }));
      expect(s.v).toEqual(zero());
      expect(s.goal).toBe(963);
    }
  });

  it("starts from zero with nothing saved", () => {
    const s = boot(null);
    expect(s.v).toEqual(zero());
    expect(s.goal).toBe(0);
    expect(s.past).toEqual([]);
  });

  it("zero is every lever at current law", () => {
    expect(zero()).toEqual(Object.fromEntries(levers.map((l) => [l.id, l.z])));
  });
});

describe("reduce", () => {
  it("does not mutate the state it is given", () => {
    const s = boot(null);
    const before = structuredClone(s);
    reduce(s, { type: "input", id: "nd", value: -10 });
    reduce(s, { type: "preset", index: 0 });
    expect(s).toEqual(before);
  });

  it("keeps at most 100 undo steps", () => {
    let s = boot(null);
    for (let i = 1; i <= 150; i++) {
      s = reduce(s, { type: "input", id: "nd", value: -(i % 100) });
      s = reduce(s, { type: "release", id: "nd" });
    }
    expect(s.past).toHaveLength(100);
  });

  it("throws on values no control can produce", () => {
    const s = boot(null);
    expect(() => reduce(s, { type: "input", id: "nd", value: 51 })).toThrow(/nd/);
    expect(() => reduce(s, { type: "input", id: "fm", value: 6 })).toThrow(/fm/);
    expect(() => reduce(s, { type: "input", id: "fm", value: 1.5 })).toThrow(/fm/);
    expect(() => reduce(s, { type: "input", id: "nd", value: Number.NaN })).toThrow(/nd/);
  });

  it("throws on an unknown lever rather than inventing one", () => {
    expect(() => reduce(boot(null), { type: "input", id: "zz", value: 1 })).toThrow(/zz/);
  });
});

describe("view", () => {
  it("reports each control's DOM value and checked state, and the pressed goal", () => {
    let s = boot(null);
    s = reduce(s, { type: "input", id: "fra", value: 1 });
    s = reduce(s, { type: "input", id: "fm", value: 3 });
    s = reduce(s, { type: "goal", goal: 963 });
    const out = view(s);
    expect(out.levers.fra).toMatchObject({ value: "on", checked: true });
    expect(out.levers.fm).toMatchObject({ value: "3", checked: null });
    expect(out.levers.sr).toMatchObject({ value: "12.4", checked: null });
    expect(out.goal).toBe(963);
  });
});
