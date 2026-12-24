import { describe, expect, it } from "vitest";
import { levers } from "../src/data/levers";
import { boot, reduce, zero } from "../src/model";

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

  it("throws on an unknown lever rather than inventing one", () => {
    expect(() => reduce(boot(null), { type: "input", id: "zz", value: 1 })).toThrow(/zz/);
  });
});
