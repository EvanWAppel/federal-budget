import { describe, expect, it } from "vitest";
import * as B from "../../src/data/baseline";
import { type Lever, levers, policies, programs, rate, taxes } from "../../src/data/levers";
import { presets } from "../../src/data/presets";
import { type LegacyLever, legacyInternals } from "../helpers/legacyInternals";

const L = legacyInternals();

/** Every value a slider can take, as the browser reports it. */
const grid = (l: Lever) =>
  Array.from({ length: Math.round((l.max - l.min) / l.step) + 1 }, (_, k) =>
    Number((l.min + k * l.step).toFixed(6)),
  );

function same(port: Lever, old: LegacyLever) {
  expect(port.id).toBe(old.id);
  const control = old.chk ? "check" : old.opts ? "select" : "range";
  expect({
    name: port.name,
    control: port.control,
    min: port.min,
    max: port.max,
    step: port.step,
    z: port.z,
    per: port.control === "select" ? undefined : port.per,
    now: port.now,
    lim: port.lim,
    lt: port.lt,
    tested: port.tested,
    tag: port.tag,
    amt: port.amt,
    flat: port.flat,
    group: port.group,
    opts: port.control === "select" ? port.opts : undefined,
  }).toEqual({
    name: old.name,
    control,
    min: old.min,
    max: old.max,
    step: old.step,
    z: old.z,
    per: old.per,
    now: old.now ?? "",
    lim: old.lim,
    lt: old.lt,
    tested: old.tested,
    tag: old.tag,
    amt: old.amt,
    flat: old.flat,
    group: old.g,
    opts: old.opts,
  });
  for (const v of grid(port)) {
    expect(port.fmt(v), `${port.id} fmt(${v})`).toBe(old.fmt(v));
    expect(port.say?.(v), `${port.id} say(${v})`).toBe(old.say?.(v));
  }
}

describe("levers match legacy exactly", () => {
  it.each([
    ["programs", programs, L.prog],
    ["policies", policies, L.pol],
    ["taxes", taxes, L.tax],
    ["rate", [rate], L.rate],
  ] as const)("%s", (_, port, old) => {
    expect(port.map((l) => l.id)).toEqual(old.map((l) => l.id));
    port.forEach((l, i) => {
      same(l, old[i] as LegacyLever);
    });
  });

  it("kinds and spend flags follow legacy's spend, pol and int", () => {
    const old = [...L.prog, ...L.pol, ...L.tax, ...L.rate];
    levers.forEach((l, i) => {
      const o = old[i] as LegacyLever;
      expect([l.id, l.spend, l.kind === "policy", l.kind === "rate"]).toEqual([
        o.id,
        !!o.spend,
        !!o.pol,
        !!o.int,
      ]);
    });
  });

  it("are frozen, so no caller can corrupt the shared tables", () => {
    for (const l of levers) expect(Object.isFrozen(l), l.id).toBe(true);
    expect(Object.isFrozen(levers)).toBe(true);
    for (const p of presets) expect(Object.isFrozen(p.values), p.name).toBe(true);
  });

  it("short labels for the benefit-reform panel match legacy", () => {
    expect(Object.fromEntries(policies.map((p) => [p.id, p.short]))).toEqual(L.short);
  });
});

describe("baseline", () => {
  it("constants match legacy", () => {
    expect([B.SP, B.RV, B.DEF, B.GDP, B.K, B.K10, B.K20]).toEqual([
      L.SP,
      L.RV,
      L.DEF,
      L.GDP,
      L.K,
      L.K10,
      L.K20,
    ]);
    expect(B.SMALL).toEqual(L.small);
  });

  it("revenue parts sum to total revenue", () => {
    const parts = Object.values(B.REVENUE_PARTS).reduce((a, b) => a + b, 0);
    expect(parts).toBeCloseTo(B.RV, 9);
  });

  it("the 3% goal is 3% of GDP", () => {
    expect(B.GOAL_3PCT).toBe(Math.round(B.GDP * 0.03));
  });

  it("big and small programs partition the programs", () => {
    expect([...B.BIG, ...B.SMALL].sort()).toEqual(programs.map((p) => p.id).sort());
  });
});

describe("presets", () => {
  it("match legacy", () => {
    expect(presets.map((p) => [p.name, p.values])).toEqual(L.presets);
  });

  it("set only real levers, within bounds and on the step grid", () => {
    const by = new Map(levers.map((l) => [l.id, l]));
    for (const p of presets)
      for (const [id, v] of Object.entries(p.values)) {
        const l = by.get(id);
        expect(l, `${p.name}: ${id}`).toBeDefined();
        if (!l) continue;
        expect(v).toBeGreaterThanOrEqual(l.min);
        expect(v).toBeLessThanOrEqual(l.max);
        const k = (v - l.min) / l.step;
        expect(Math.abs(k - Math.round(k))).toBeLessThan(1e-9);
      }
  });
});

describe("lookup", () => {
  it("finds every lever by id and throws on an unknown one", async () => {
    const { lever } = await import("../../src/data/levers");
    for (const l of levers) expect(lever(l.id)).toBe(l);
    expect(() => lever("zz")).toThrow(/zz/);
  });

  it("every lever has a definition for its tooltip", async () => {
    const { definitions } = await import("../../src/data/definitions");
    for (const l of levers) expect(definitions[l.id], l.id).toBeDefined();
  });
});
