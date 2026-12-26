// The page's state and everything it shows, as pure functions. Ported from the legacy
// script's ch/gain/sum, draw(), load(), the copy handler and the reference panels. Sums run
// in legacy's order so floating-point results match the goldens exactly (D-002).
import {
  BIG,
  DEF,
  GOAL_3PCT,
  INTEREST,
  OFFSETTING,
  REVENUE_PARTS,
  RV,
  SMALL,
  SP,
} from "./data/baseline";
import { type Lever, lever, levers, policies, programs, rate, taxes } from "./data/levers";
import { presets } from "./data/presets";
import { bn, f, tr } from "./format";

/** Lever id → setting. */
export type Plan = Readonly<Record<string, number>>;

export interface State {
  readonly v: Plan;
  readonly goal: number;
  /** Undo stack, oldest first, at most UNDO_LIMIT. */
  readonly past: readonly Plan[];
  /** Lever being dragged: input events on it share one undo step until release. */
  readonly held: string | null;
}

export type Action =
  | { type: "input"; id: string; value: number }
  | { type: "release"; id: string }
  | { type: "preset"; index: number }
  | { type: "goal"; goal: number }
  | { type: "undo" }
  | { type: "reset" };

export const UNDO_LIMIT = 100;
export const STORAGE_KEY = "budget-plan";

export const zero = (): Plan => Object.fromEntries(levers.map((l) => [l.id, l.z]));

const at = (v: Plan, id: string): number => {
  const x = v[id];
  if (x === undefined) throw new Error(`plan has no lever ${id}`);
  return x;
};

// ---- effects ----

/** Policies shrink with an across-the-board cut to their program; the wage cap is worth more at a higher rate. */
const mul = (l: Lever, v: Plan): number =>
  l.kind === "policy" && l.group
    ? 1 + at(v, l.group) / 100
    : l.id === "cap"
      ? at(v, "sr") / 12.4
      : 1;

/** Raw change to outlays (spending levers) or revenue (taxes), $ billions. */
export function change(l: Lever, v: Plan): number {
  const x = at(v, l.id);
  const raw = l.control === "select" ? optionChange(l, x) : (x - l.z) * l.per;
  return raw * mul(l, v);
}

function optionChange(l: Lever & { control: "select" }, x: number): number {
  const o = l.opts[x];
  if (!o) throw new Error(`${l.id}: no option ${x}`);
  return o[1];
}

/** Deficit reduction from one lever: positive closes the gap. */
export const gain = (l: Lever, v: Plan): number => (l.spend ? -change(l, v) : change(l, v));

const sum = (ls: readonly Lever[], v: Plan) => ls.reduce((t, l) => t + gain(l, v), 0);

export interface Totals {
  /** Deficit reduction from spending levers. */
  cut: number;
  /** Deficit reduction from taxes. */
  rev: number;
  spending: number;
  revenue: number;
  deficit: number;
}

export function totals(v: Plan): Totals {
  const cut = sum(programs, v) + sum(policies, v) + sum([rate], v);
  const rev = sum(taxes, v);
  const spending = SP - cut;
  const revenue = RV + rev;
  return { cut, rev, spending, revenue, deficit: spending - revenue };
}

// ---- state ----

const inRange = (l: Lever, x: unknown): x is number =>
  typeof x === "number" &&
  x >= l.min &&
  x <= l.max &&
  // D-008: a select's value indexes its options, so it must be whole.
  (l.control !== "select" || Number.isInteger(x));

/** State from a saved plan (localStorage's raw string, or null). Invalid values fall back to current law. */
export function boot(saved: string | null): State {
  let d: unknown = null;
  if (saved !== null) {
    try {
      d = JSON.parse(saved);
    } catch {
      // A corrupt saved plan means starting fresh, as legacy does.
      d = null;
    }
  }
  const rec = (x: unknown): Record<string, unknown> | null =>
    x && typeof x === "object" ? (x as Record<string, unknown>) : null;
  const saveObj = rec(d);
  const sv = rec(saveObj?.v);
  const v: Record<string, number> = { ...zero() };
  if (sv)
    for (const l of levers) {
      const x = sv[l.id];
      if (inRange(l, x)) v[l.id] = x;
    }
  return { v, goal: saveObj?.goal === GOAL_3PCT ? GOAL_3PCT : 0, past: [], held: null };
}

const pushed = (s: State): readonly Plan[] => [...s.past, s.v].slice(-UNDO_LIMIT);

export function reduce(s: State, a: Action): State {
  switch (a.type) {
    case "input": {
      // The DOM has already clamped and parsed the value; anything else is a caller bug.
      const l = lever(a.id);
      if (!inRange(l, a.value)) throw new Error(`${a.id}: no control can produce ${a.value}`);
      const past = s.held === a.id ? s.past : pushed(s);
      return { ...s, past, held: a.id, v: { ...s.v, [a.id]: a.value } };
    }
    case "release":
      return { ...s, held: null };
    case "preset": {
      const p = presets[a.index];
      if (!p) throw new Error(`no preset ${a.index}`);
      return { ...s, past: pushed(s), v: { ...zero(), ...p.values } };
    }
    case "goal":
      return { ...s, goal: a.goal };
    case "undo": {
      const prev = s.past.at(-1);
      return prev ? { ...s, past: s.past.slice(0, -1), v: prev } : s;
    }
    case "reset":
      return { ...s, past: pushed(s), v: zero() };
  }
}

// ---- view ----

export interface Segment {
  t: string;
  x: string;
  className: string;
  label: string;
  html: string;
  width: string;
}

export interface LeverView {
  shown: string;
  effect: string;
  /** The effect reads "Adds": this setting widens the gap. */
  widens: boolean;
  /** Note text: the consequence, or the lever's fixed tag. */
  note: string;
  /** "Beyond the … CBO tested" warning, appended to the note when set. */
  warn: string | null;
  /** Sliders only. */
  valueText: string | null;
  /** Sliders only: track gradient for --fill. */
  fill: string | null;
  /** The control's DOM value: the setting for sliders and selects, "on" for checkboxes. */
  value: string;
  /** Checkboxes only. */
  checked: boolean | null;
}

export interface View {
  headline: string;
  meter: string;
  split: string;
  spendingTotal: string;
  revenueTotal: string;
  spendingBar: Segment[];
  revenueBar: Segment[];
  /** Billions that span the full bar width: baseline outlays, or a larger total. */
  scale: number;
  /** The goal is reached: the headline is "Balanced", "Goal met" or a surplus. */
  met: boolean;
  levers: Record<string, LeverView>;
  /** Pressed goal button: 0 (balanced) or GOAL_3PCT. */
  goal: number;
  presetsPressed: number[];
  undoDisabled: boolean;
}

function segment(t: string, name: string, x: number, tot: number, className = ""): Segment[] {
  const w = (x / tot) * 100;
  if (w <= 0) return [];
  return [
    {
      t,
      x: bn(x),
      className,
      label: `${name}, ${bn(x)}`,
      html: `${name}<br>${f(x)}`,
      width: `calc(${w}% - 2px)`,
    },
  ];
}

function leverView(l: Lever, v: Plan): LeverView {
  const x = at(v, l.id);
  const g = gain(l, v);
  const slider = l.control === "range";
  const p = (q: number) => ((q - l.min) / (l.max - l.min)) * 100;
  const a = p(Math.min(x, l.z));
  const b = p(Math.max(x, l.z));
  const check = l.control === "check";
  return {
    value: check ? "on" : String(x),
    checked: check ? !!x : null,
    shown: l.fmt(x),
    effect: x === l.z ? "" : `${g < 0 ? "Adds " : l.spend ? "Saves " : "Raises "}$${f(g)}B`,
    widens: x !== l.z && g < 0,
    note: x !== l.z && l.say ? l.say(x) : (l.tag ?? ""),
    warn:
      l.lim !== undefined && l.lim !== 0 && x - l.z > l.lim + 1e-9
        ? `Beyond the ${l.lt} CBO tested, so this likely overstates the effect`
        : null,
    valueText: slider ? `${l.fmt(x)}, ${g < 0 ? "adds " : "saves "}${bn(g)}` : null,
    fill: slider
      ? `linear-gradient(90deg,var(--track) ${a}%,var(--ink) ${a}% ${b}%,var(--track) ${b}%)`
      : null,
  };
}

export function view(s: State): View {
  const { v, goal } = s;
  const { cut, rev, spending: S, revenue: R, deficit: D } = totals(v);
  const need = DEF - goal;
  const left = D - goal;
  const max = Math.max(S, R, SP);

  const own = (id: string) => policies.filter((l) => l.group === id);
  const outlay = (id: string) =>
    (lever(id).amt ?? 0) * (1 + at(v, id) / 100) + own(id).reduce((t, l) => t + change(l, v), 0);
  const other = Math.max(0, SMALL.reduce((t, id) => t + outlay(id), 0) - OFFSETTING);
  const interest = INTEREST + change(rate, v);
  // Same association as legacy: (… + other + INTEREST) + change, not other + interest.
  const raw = BIG.reduce((t, id) => t + outlay(id), 0) + other + INTEREST + change(rate, v);
  const fit = S / raw;

  const spendingBar = [
    ...segment("ir", "Interest", interest * fit, max, "k"),
    ...BIG.flatMap((id) => segment(id, lever(id).name, outlay(id) * fit, max)),
    ...segment("all", "All other programs", other * fit, max),
  ];
  const c = (id: string) => change(lever(id), v);
  const revenueBar = [
    ...segment(
      "it",
      "Income tax",
      REVENUE_PARTS.incomeTax + c("b1") + c("b2") + c("b3") + c("cg"),
      max,
    ),
    ...segment("ptx", "Payroll taxes", REVENUE_PARTS.payroll + c("sr") + c("hi") + c("cap"), max),
    ...segment("co", "Corporate tax", REVENUE_PARTS.corporate + c("co"), max),
    ...segment("cu", "Tariffs", REVENUE_PARTS.tariffs + c("cu"), max),
    ...segment("oth", "Other", REVENUE_PARTS.other + c("gs"), max),
    ...segment("nt", "New taxes", c("vt") + c("cb"), max),
    ...(D > 0 ? segment("def", "Deficit", D, max, "gap") : []),
  ];

  const headline =
    left > 0.5
      ? tr(left) + (goal ? " to go" : " short")
      : goal
        ? "Goal met"
        : D < -0.5
          ? `${tr(D)} surplus`
          : "Balanced";
  const w = (n: string, x: number) =>
    `${n} ${Math.abs(x) < 0.5 ? "$0" : (x > 0 ? "closes " : "widens the gap by ") + bn(x)}`;
  const split =
    `${w("Spending", cut)} · ${w("Revenue", rev)}` +
    (goal ? ` · Deficit ${D > 0 ? tr(D) : "gone"}` : "");

  const z = zero();
  const presetsPressed = presets.flatMap((p, i) => {
    const t: Plan = { ...z, ...p.values };
    return levers.every((l) => v[l.id] === t[l.id]) ? [i] : [];
  });

  return {
    headline,
    met: left <= 0.5,
    scale: max,
    meter: `${Math.max(0, Math.min(100, ((cut + rev) / need) * 100))}%`,
    split,
    spendingTotal: tr(S),
    revenueTotal: tr(R),
    spendingBar,
    revenueBar,
    levers: Object.fromEntries(levers.map((l) => [l.id, leverView(l, v)])),
    goal,
    presetsPressed,
    undoDisabled: s.past.length === 0,
  };
}

/** "Copy my plan" text. Note legacy sums every lever in table order here, not cut + rev. */
export function copyText(v: Plan): string {
  const D = DEF - sum(levers, v);
  const lines = levers
    .filter((l) => v[l.id] !== l.z)
    .map((l) => {
      const x = at(v, l.id);
      const g = gain(l, v);
      const setting = l.control === "select" ? (l.opts[x]?.[0] ?? "") : l.fmt(x);
      return `${l.flat ? `${l.name}, all at once` : l.name}: ${setting} (${g < 0 ? "adds" : "closes"} ${bn(g)})`;
    });
  return [
    "My federal budget plan (fiscal 2026 dollars)",
    ...lines,
    D > 0.5 ? `Deficit left: ${tr(D)}` : `Surplus: ${tr(D)}`,
  ].join("\n");
}

// ---- reference panels (static) ----

export interface PanelRow {
  /** HTML: plain text, or <b>…</b> for a total row. */
  label: string;
  width: string;
  shown: string;
}

export interface Panels {
  eliminate: PanelRow[];
  reforms: PanelRow[];
  alone: [string, string][];
}

export function panels(): Panels {
  const eliminate = [...programs]
    .sort((a, b) => (b.amt ?? 0) - (a.amt ?? 0))
    .map((l) => {
      const p = ((l.amt ?? 0) / DEF) * 100;
      return { label: l.name, width: `${p}%`, shown: `${Math.round(p)}%` };
    });

  const row = (label: string, p: number): PanelRow => ({
    label,
    width: `${p}%`,
    shown: `${p < 9.95 ? p.toFixed(1) : Math.round(p)}%`,
  });
  const top = (l: Lever) =>
    (-(l.control === "select"
      ? (l.opts[5]?.[1] ?? 0)
      : l.control === "check"
        ? l.per
        : ((l.tested ?? l.z) - l.z) * l.per) /
      DEF) *
    100;
  const reforms = [
    ...[...policies].sort((a, b) => top(b) - top(a)).map((l) => row(l.short ?? l.name, top(l))),
    row(
      "<b>All ten together</b>",
      policies.reduce((t, l) => t + top(l), 0),
    ),
  ];

  const per = (id: string) => {
    const l = lever(id);
    if (l.control === "select") throw new Error(`${id} has no per`);
    return l.per;
  };
  const a = (id: string) => DEF / per(id);
  const every = DEF / (per("b1") + per("b2") + per("b3"));
  const alone: [string, string][] = [
    ["Income tax, every bracket", `${Math.round(10 + every)}% to ${Math.round(37 + every)}%`],
    ["Value-added tax", `${a("vt").toFixed(0)}%`],
    ["Social Security payroll tax", `${(12.4 + a("sr")).toFixed(0)}%`],
    ["Medicare payroll tax", `${(2.9 + a("hi")).toFixed(0)}%`],
    ["Average tariff", `${(10 + a("cu")).toFixed(0)}%`],
    ["Gas tax", `About $${((18.4 + a("gs")) / 100).toFixed(0)} a gallon`],
    ["Carbon tax", `About $${Math.round(a("cb") / 10) * 10} a ton`],
    ["Income tax, top two brackets", "Impossible (over 100%)"],
    ["Corporate income tax", "Impossible (over 100%)"],
    ["Capital gains", "Impossible (over 100%)"],
    ["Remove Social Security wage cap", `Closes ${Math.round((per("cap") / DEF) * 100)}% at most`],
  ];
  return { eliminate, reforms, alone };
}
