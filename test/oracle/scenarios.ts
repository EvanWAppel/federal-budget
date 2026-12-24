// The fixed scenario list the golden master records (T-O02). Lever ids are the page's
// element ids; bounds resolve from each control at run time and land in the recorded state.
import type { Action } from "./harness";

export interface Scenario {
  name: string;
  saved?: string;
  actions: Action[];
}

export const programs = [
  "ss",
  "mc",
  "nd",
  "md",
  "is",
  "va",
  "he",
  "tr",
  "ju",
  "ed",
  "fa",
  "sc",
  "ot",
];
export const policySliders = ["pb", "ma"];
export const policyBoxes = ["fra", "col", "di", "ag", "op", "gm", "bd"];
export const taxSliders = ["b1", "b2", "b3", "cg", "co", "sr", "hi", "vt", "cu", "gs", "cb"];
export const ranges = [...programs, ...policySliders, ...taxSliders, "ir"];
export const boxes = [...policyBoxes, "cap"];
const PRESETS = 6;

const set = (id: string, to: number | "min" | "max" | "nudge"): Action => ({ kind: "set", id, to });
const toggle = (id: string): Action => ({ kind: "toggle", id });
const undo: Action = { kind: "undo" };

export const scenarios: Scenario[] = [
  { name: "zero", actions: [] },
  { name: "goal-3pct", actions: [{ kind: "goal", value: 963 }] },
  ...Array.from({ length: PRESETS }, (_, i) => [
    { name: `preset-${i}`, actions: [{ kind: "preset", index: i } as Action] },
    {
      name: `preset-${i}-goal-3pct`,
      actions: [{ kind: "preset", index: i } as Action, { kind: "goal", value: 963 } as Action],
    },
  ]).flat(),
  ...ranges.flatMap((id) =>
    (["min", "max", "nudge"] as const).map((to) => ({
      name: `${id}-${to}`,
      actions: [set(id, to)],
    })),
  ),
  ...boxes.map((id) => ({ name: `${id}-on`, actions: [toggle(id)] })),
  ...[1, 2, 3, 4, 5].map((i) => ({ name: `fm-${i}`, actions: [set("fm", i)] })),

  // Interactions the model has to get right.
  {
    name: "ss-cut-with-policies",
    actions: [set("ss", -50), toggle("fra"), toggle("col"), toggle("di"), set("fm", 5)],
  },
  { name: "ss-raise-with-policy", actions: [set("ss", "max"), toggle("fra")] },
  {
    name: "mc-cut-with-policies",
    actions: [
      set("mc", -50),
      ...["ag", "op", "gm", "bd"].map(toggle),
      set("pb", "max"),
      set("ma", "max"),
    ],
  },
  { name: "cap-high-rate", actions: [set("sr", "max"), toggle("cap")] },
  { name: "cap-low-rate", actions: [set("sr", "min"), toggle("cap")] },
  { name: "surplus", actions: [...taxSliders.map((id) => set(id, "max")), toggle("cap")] },
  {
    name: "surplus-goal-3pct",
    actions: [
      ...taxSliders.map((id) => set(id, "max")),
      toggle("cap"),
      { kind: "goal", value: 963 },
    ],
  },
  { name: "widen", actions: [...programs.map((id) => set(id, "max")), set("ir", "max")] },
  { name: "eliminate-everything", actions: programs.map((id) => set(id, "min")) },

  // Undo, reset and goal sequences.
  {
    name: "drag-then-undo",
    actions: [
      { kind: "drag", id: "nd", to: -10 },
      { kind: "drag", id: "nd", to: -20 },
      { kind: "release", id: "nd" },
      set("md", -5),
      undo,
    ],
  },
  { name: "reset-then-undo", actions: [{ kind: "preset", index: 5 }, { kind: "reset" }, undo] },
  {
    name: "preset-then-undo",
    actions: [{ kind: "preset", index: 1 }, { kind: "preset", index: 2 }, undo],
  },
  {
    name: "goal-toggle",
    actions: [
      { kind: "goal", value: 963 },
      { kind: "goal", value: 0 },
    ],
  },
  {
    name: "undo-depth",
    actions: [
      ...Array.from({ length: 100 }, (_, i) => set("nd", -(i + 1))),
      set("md", -1),
      ...Array.from({ length: 101 }, () => undo),
    ],
  },

  // Saved plans read at boot. Legacy-format plans are excluded (D-005).
  {
    name: "saved-valid",
    saved: JSON.stringify({ v: { co: 28, b1: 3, fra: 1, fm: 2 }, goal: 963 }),
    actions: [],
  },
  {
    name: "saved-out-of-range",
    saved: JSON.stringify({ v: { co: 99, nd: -500, fm: 9, ss: "x", zz: 5 }, goal: 5 }),
    actions: [],
  },
  { name: "saved-corrupt", saved: "not json{", actions: [] },
  { name: "saved-no-plan", saved: JSON.stringify({ goal: 963 }), actions: [] },
  { name: "saved-null", saved: "null", actions: [] },
  // Accepted by legacy validation though a browser slider can't reach it.
  {
    name: "saved-off-step",
    saved: JSON.stringify({ v: { sr: 12.5, nd: -7 }, goal: 0 }),
    actions: [],
  },
  // Not recorded: a saved non-integer option index (fm: 1.5) passes legacy validation and then
  // crashes draw(). The port rejects it instead; see DECISIONS D-008.
];
