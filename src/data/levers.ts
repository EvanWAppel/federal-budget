// Every lever on the page, ported verbatim from the legacy page. `per` is the change in
// 2026 dollars ($ billions) per unit of the lever; expressions are kept exactly as legacy
// wrote them so the floating-point results match bit for bit.
import { cash, ml, pc, sg } from "../format";
import { GDP, K, K10, K20 } from "./baseline";

export type Kind = "program" | "policy" | "tax" | "rate";
export type Control = "range" | "check" | "select";

interface LeverBase {
  readonly id: string;
  readonly name: string;
  readonly kind: Kind;
  /** Spending lever (a positive change adds outlays) rather than revenue. */
  readonly spend: boolean;
  readonly min: number;
  readonly max: number;
  readonly step: number;
  /** Current-law setting. */
  readonly z: number;
  /** "now …" label after the name; "" for none. */
  readonly now: string;
  readonly fmt: (v: number) => string;
  readonly say?: (v: number) => string;
  /** Furthest CBO tested, in lever units above z, and how to say it. */
  readonly lim?: number;
  readonly lt?: string;
  /** Policies: setting CBO tested, for the benefit-reform panel. */
  readonly tested?: number;
  /** Fixed note shown under the lever. */
  readonly tag?: string;
  /** Programs: 2026 outlays. */
  readonly amt?: number;
  /** ss and mc: label of the across-the-board row. */
  readonly flat?: string;
  /** Policies: which program they belong to. */
  readonly group?: "ss" | "mc";
  /** Policies: short label for the benefit-reform panel. */
  readonly short?: string;
}

/** Sliders and checkboxes: the change is (v − z) × per. */
export interface SliderLever extends LeverBase {
  readonly control: "range" | "check";
  readonly per: number;
}

/** Selects: each option carries its own change; there is no per. */
export interface SelectLever extends LeverBase {
  readonly control: "select";
  /** [label, change in outlays]. */
  readonly opts: readonly (readonly [string, number])[];
}

export type Lever = SliderLever | SelectLever;

/** Loose shape the tables below are written in; toLever() checks it. */
type Spec = {
  -readonly [K in keyof LeverBase]?: LeverBase[K];
} & {
  control?: Control;
  per?: number;
  opts?: readonly (readonly [string, number])[];
};

function deepFreeze<T>(x: T): T {
  if (x && typeof x === "object" && !Object.isFrozen(x)) {
    Object.freeze(x);
    for (const v of Object.values(x)) deepFreeze(v);
  }
  return x;
}

function toLever(s: Spec): Lever {
  const { control, per, opts, id, name, kind, spend, min, max, step, z, now, fmt, ...rest } = s;
  if (
    id === undefined ||
    name === undefined ||
    kind === undefined ||
    spend === undefined ||
    min === undefined ||
    max === undefined ||
    step === undefined ||
    z === undefined ||
    now === undefined ||
    fmt === undefined ||
    control === undefined
  )
    throw new Error(`lever ${id ?? "?"} is missing a required field`);
  const base = { id, name, kind, spend, min, max, step, z, now, fmt, ...rest };
  if (control === "select") {
    if (!opts || per !== undefined) throw new Error(`select lever ${id} needs opts and no per`);
    return deepFreeze({ ...base, control, opts });
  }
  if (per === undefined || opts) throw new Error(`lever ${id} needs per and no opts`);
  return deepFreeze({ ...base, control, per });
}

const onOff = (v: number) => (v ? "On" : "Off");

type ProgramSpec = [id: string, name: string, amt: number, say?: (v: number) => string];
const programSpecs: ProgramSpec[] = [
  [
    "ss",
    "Social Security",
    1667.1,
    (v) =>
      `About ${cash((1947 * v) / 100)} a month ${ml(v, "less", "more")} on the average benefit of $1,947, for 71.8 million people`,
  ],
  [
    "mc",
    "Medicare",
    1072.6,
    (v) =>
      `About ${cash(((1072600 / 70) * v) / 100)} a year ${ml(v, "less", "more")} per person, for about 70 million people`,
  ],
  [
    "nd",
    "Defense",
    965.2,
    (v) =>
      `Defense goes from 3.0% of GDP to ${(((965.2 * (1 + v / 100)) / GDP) * 100).toFixed(1)}%`,
  ],
  [
    "md",
    "Medicaid",
    723,
    (v) =>
      `About ${cash(((723000 / 65.6) * v) / 100)} a year ${ml(v, "less", "more")} per person, for 65.6 million people`,
  ],
  ["is", "Income support", 694.2],
  ["va", "Veterans", 416.2],
  ["he", "Other health", 302.6],
  ["tr", "Transportation", 142.9],
  ["ju", "Justice and border", 109.9],
  ["ed", "Education and training", 107.6],
  ["fa", "Foreign affairs", 48],
  ["sc", "Science and space", 39.9],
  ["ot", "Everything else", 209.9],
];
const flat: Record<string, string> = {
  ss: "Change all benefits at once",
  mc: "Change all Medicare spending at once",
};

export const programs: readonly Lever[] = programSpecs.map(([id, name, amt, say]) =>
  toLever({
    id,
    name,
    kind: "program",
    control: "range",
    spend: true,
    amt,
    min: -100,
    max: 50,
    step: 1,
    z: 0,
    per: amt / 100,
    now: "",
    fmt: (v) => (v ? `${sg(v)}${Math.abs(v)}%` : "0%"),
    ...(say ? { say } : {}),
    ...(flat[id] ? { flat: flat[id] } : {}),
  }),
);

type PolicySpec = Spec & Required<Pick<Spec, "id" | "name" | "short" | "group">>;
const policySpecs: PolicySpec[] = [
  {
    id: "fra",
    group: "ss",
    name: "Raise full retirement age to 70",
    short: "Retirement age 70",
    control: "check",
    per: -50 * K10,
  },
  {
    id: "fm",
    group: "ss",
    name: "Benefit formula for new retirees",
    short: "Flat benefit (125%)",
    control: "select",
    opts: [
      ["Current law", 0],
      ["Trim top 30% of earners, over 9 years", -18 * K10],
      ["Trim top half of earners, over 9 years", -44 * K10],
      ["Trim top half of earners, over 5 years", -68 * K10],
      ["Flat benefit, 150% of poverty line", -100 * K10],
      ["Flat benefit, 125% of poverty line", -193 * K10],
    ],
  },
  {
    id: "col",
    group: "ss",
    name: "Slower cost-of-living increases",
    short: "Slower cost-of-living",
    control: "check",
    per: -64.7 * K10,
  },
  {
    id: "di",
    group: "ss",
    name: "Stricter disability work rule",
    short: "Disability work rule",
    control: "check",
    per: -12.3 * K10,
  },
  {
    id: "ag",
    group: "mc",
    name: "Raise Medicare age to 67",
    short: "Medicare age 67",
    control: "check",
    per: (-7.1 * 31902) / 29803,
  },
  {
    id: "pb",
    group: "mc",
    name: "Part B premium share",
    short: "Part B premium 35%",
    now: "now 25% of cost",
    min: 25,
    max: 50,
    z: 25,
    per: (-101 / 10) * K10,
    lim: 10,
    lt: "35%",
    fmt: (v) => `${v}%`,
    tested: 35,
  },
  {
    id: "ma",
    group: "mc",
    name: "Cut Medicare Advantage rates",
    short: "Advantage rates −10%",
    max: 30,
    per: (-89 / 10) * K10,
    lim: 10,
    lt: "10%",
    fmt: (v) => (v ? `−${v}%` : "0%"),
    tested: 10,
  },
  {
    id: "op",
    group: "mc",
    name: "Equal pay for outpatient care",
    short: "Outpatient prices",
    control: "check",
    per: -30 * K10,
  },
  {
    id: "gm",
    group: "mc",
    name: "Cap teaching hospital payments",
    short: "Teaching hospitals",
    control: "check",
    per: -26 * K10,
  },
  {
    id: "bd",
    group: "mc",
    name: "Stop covering bad debt",
    short: "Bad debt",
    control: "check",
    per: -6.8 * K10,
  },
];

export const policies: readonly Lever[] = policySpecs.map((l) =>
  toLever({
    kind: "policy",
    control: "range",
    spend: true,
    now: "",
    z: 0,
    min: 0,
    max: l.opts ? l.opts.length - 1 : 1,
    step: 1,
    fmt: l.opts ? () => "" : onOff,
    ...l,
  }),
);

const span = (a: number[], v: number) => `${a.map((x) => +(x + v).toFixed(1)).join(", ")}%`;
const split = (z: number) => (v: number) =>
  `${cash((60000 * (v - z)) / 200)} a year ${ml(v - z, "less", "more")} from a $60,000 worker, and the same from the employer`;

/** payroll: say how a rate change splits between worker and employer, measured from z. */
type TaxSpec = Spec &
  Required<Pick<Spec, "id" | "name" | "min" | "max" | "step" | "z" | "per" | "fmt">> & {
    payroll?: true;
  };
const taxSpecs: TaxSpec[] = [
  {
    id: "b1",
    name: "Income tax, bottom three brackets",
    min: -3,
    max: 20,
    step: 0.5,
    z: 0,
    per: ((267.4 - 68.5) / 2) * K,
    lim: 2,
    lt: "2 points",
    fmt: (v) => span([10, 12, 22], v),
  },
  {
    id: "b2",
    name: "Income tax, middle two",
    min: -3,
    max: 30,
    step: 0.5,
    z: 0,
    per: ((68.5 - 32.9) / 2) * K,
    lim: 2,
    lt: "2 points",
    fmt: (v) => span([24, 32], v),
  },
  {
    id: "b3",
    name: "Income tax, top two",
    min: -3,
    max: 40,
    step: 0.5,
    z: 0,
    per: (32.9 / 2) * K,
    lim: 2,
    lt: "2 points",
    fmt: (v) => span([35, 37], v),
  },
  {
    id: "cg",
    name: "Capital gains",
    min: 0,
    max: 20,
    step: 0.5,
    z: 0,
    per: (10.2 / 2) * K,
    lim: 2,
    lt: "2 points",
    fmt: (v) => span([0, 15, 20], v),
  },
  {
    id: "co",
    name: "Corporate income tax",
    now: "now 21%",
    min: 15,
    max: 40,
    step: 1,
    z: 21,
    per: (32.6 / 2) * K,
    lim: 2,
    lt: "23%",
    fmt: (v) => `${v}%`,
  },
  {
    id: "sr",
    name: "Social Security payroll tax",
    now: "now 12.4%",
    min: 6.4,
    max: 24.4,
    step: 0.2,
    z: 12.4,
    per: 73.9 * K20,
    lim: 2,
    lt: "14.4%",
    fmt: pc,
    payroll: true,
  },
  {
    id: "cap",
    name: "Remove Social Security wage cap",
    control: "check",
    min: 0,
    max: 1,
    step: 1,
    z: 0,
    per: 190.1 * K,
    fmt: onOff,
  },
  {
    id: "hi",
    name: "Medicare payroll tax",
    now: "now 2.9%",
    min: 0.9,
    max: 14.9,
    step: 0.2,
    z: 2.9,
    per: 91.6 * K20,
    lim: 2,
    lt: "4.9%",
    fmt: pc,
    payroll: true,
  },
  {
    id: "vt",
    name: "Value-added tax",
    now: "none today",
    min: 0,
    max: 25,
    step: 1,
    z: 0,
    per: (450 / 5) * K,
    lim: 5,
    lt: "5%",
    fmt: (v) => `${v}%`,
    say: (v) => `A ${v}% tax built into the price of most goods and services`,
  },
  {
    id: "cu",
    name: "Average tariff",
    now: "now about 10%",
    min: 2,
    max: 40,
    step: 0.5,
    z: 10,
    per: (46.3 / 2) * K,
    lim: 2,
    lt: "2-point increase",
    fmt: pc,
  },
  {
    id: "gs",
    name: "Gas tax",
    now: "now 18.4¢ a gallon",
    min: 0.4,
    max: 98.4,
    step: 1,
    z: 18.4,
    per: (50.2 / 30) * K,
    lim: 30,
    lt: "48.4¢",
    fmt: (v) => `${+v.toFixed(1)}¢`,
  },
  {
    id: "cb",
    name: "Carbon tax",
    now: "none today",
    min: 0,
    max: 100,
    step: 5,
    z: 0,
    per: (88.2 / 25) * K,
    lim: 25,
    lt: "$25 a ton",
    fmt: (v) => `$${v} a ton`,
  },
];

export const taxes: readonly Lever[] = taxSpecs.map(({ payroll, ...l }) =>
  toLever({
    kind: "tax",
    control: "range",
    spend: false,
    now: "",
    ...l,
    ...(payroll ? { say: split(l.z) } : {}),
  }),
);

export const rate: Lever = toLever({
  id: "ir",
  name: "Interest rate on the debt",
  kind: "rate",
  control: "range",
  spend: true,
  now: "",
  tag: "Not a policy choice, but it matters. Now about 3.4%.",
  min: 2,
  max: 7,
  step: 0.1,
  z: 3.4,
  per: 324,
  fmt: pc,
});

/** All levers in legacy order: programs, policies, taxes, rate. */
export const levers: readonly Lever[] = Object.freeze([...programs, ...policies, ...taxes, rate]);

export const byId: ReadonlyMap<string, Lever> = new Map(levers.map((l) => [l.id, l]));

export function lever(id: string): Lever {
  const l = byId.get(id);
  if (!l) throw new Error(`unknown lever: ${id}`);
  return l;
}
