// "Try a plan" presets, ported verbatim from the legacy page. Unlisted levers sit at z.
import { SMALL } from "./baseline";
import { programs } from "./levers";

export interface Preset {
  name: string;
  values: Readonly<Record<string, number>>;
}

const P = programs.map((l) => l.id);
const same = (ids: readonly string[], x: number) => Object.fromEntries(ids.map((i) => [i, x]));

export const presets: readonly Preset[] = Object.freeze(
  [
    { name: "Cut every program 31%", values: same(P, -31) },
    {
      name: "Spare seniors, veterans, defense",
      values: same(
        P.filter((i) => !["ss", "mc", "va", "nd"].includes(i)),
        -84,
      ),
    },
    { name: "Eliminate smaller programs", values: same(SMALL, -100) },
    { name: "Taxes only", values: { b1: 8, b2: 8, b3: 18, hi: 7.1, cap: 1, co: 35, cb: 25 } },
    {
      name: "Every benefit reform",
      values: { fra: 1, fm: 5, col: 1, di: 1, ag: 1, pb: 35, ma: 10, op: 1, gm: 1, bd: 1 },
    },
    {
      name: "Half cuts, half taxes",
      values: { ...same(P, -15), b1: 3, b2: 3, b3: 3, cap: 1, co: 28, vt: 5 },
    },
  ].map((p) => Object.freeze({ ...p, values: Object.freeze(p.values) })),
);
