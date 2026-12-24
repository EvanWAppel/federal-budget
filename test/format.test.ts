import { describe, expect, it } from "vitest";
import { bn, cash, f, ml, pc, sg, tr } from "../src/format";
import { legacyInternals } from "./helpers/legacyInternals";

const L = legacyInternals();
const samples = [
  0, -0, 0.4, 0.5, 1.5, 2.5, -0.5, -1.5, 12.345, 99.95, 963, 999.4, 999.5, 1000, 1051.8, 1992.5,
  -1992.5, 7395.8, 12345.678, -0.0001, 1e6, 3.14, 24.400000000000002,
];

describe("format matches legacy", () => {
  it.each([
    ["f", f, L.f],
    ["sg", sg, L.sg],
    ["bn", bn, L.bn],
    ["tr", tr, L.tr],
    ["cash", cash, L.cash],
    ["pc", pc, L.pc],
  ] as const)("%s", (_, port, legacy) => {
    for (const n of samples) expect(port(n), String(n)).toBe(legacy(n));
  });

  it("ml", () => {
    for (const n of samples) expect(ml(n, "less", "more")).toBe(L.ml(n, "less", "more"));
  });
});
