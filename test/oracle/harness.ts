// Golden-master harness (D-002). Drives a booted page the way a reader would and records
// what it shows. Works on any Window, so G5 can point it at the TypeScript build.
import { readFileSync } from "node:fs";
import { JSDOM, VirtualConsole } from "jsdom";
import { legacyPath } from "../helpers/paths";

export type Action =
  | { kind: "set"; id: string; to: number | "min" | "max" | "nudge" }
  | { kind: "drag"; id: string; to: number }
  | { kind: "release"; id: string }
  | { kind: "toggle"; id: string }
  | { kind: "preset"; index: number }
  | { kind: "goal"; value: 0 | 963 }
  | { kind: "undo" }
  | { kind: "reset" };

export interface Page {
  window: Window & typeof globalThis;
  document: Document;
  errors: string[];
  clipboard: string[];
}

export interface Segment {
  t: string;
  x: string;
  className: string;
  label: string;
  html: string;
  width: string;
}

export interface Lever {
  value: string;
  checked: boolean | null;
  shown: string;
  effect: string;
  note: string;
  valueText: string | null;
  fill: string;
}

export interface Snapshot {
  state: { v: Record<string, number>; goal: number };
  headline: string;
  meter: string;
  split: string;
  spendingTotal: string;
  revenueTotal: string;
  spendingBar: Segment[];
  revenueBar: Segment[];
  levers: Record<string, Lever>;
  goalsPressed: string[];
  presetsPressed: string[];
  undoDisabled: boolean;
}

const URL = "https://federal-budget.test/";

/** jsdom lacks these; the page calls ResizeObserver at top level, so stub before parse. */
export function installStubs(window: Window & typeof globalThis, clipboard: string[]): void {
  window.ResizeObserver = class {
    observe() {}
    unobserve() {}
    disconnect() {}
  };
  Object.defineProperty(window.navigator, "clipboard", {
    configurable: true,
    value: {
      writeText: async (text: string) => {
        clipboard.push(text);
      },
    },
  });
}

export function bootLegacy(opts: { saved?: string } = {}): Page {
  const errors: string[] = [];
  const clipboard: string[] = [];
  const virtualConsole = new VirtualConsole();
  virtualConsole.on("jsdomError", (e) => errors.push(e.stack ?? e.message));
  const dom = new JSDOM(readFileSync(legacyPath, "utf8"), {
    url: URL,
    runScripts: "dangerously",
    pretendToBeVisual: true,
    virtualConsole,
    beforeParse(window) {
      const w = window as unknown as Window & typeof globalThis;
      installStubs(w, clipboard);
      if (opts.saved !== undefined) w.localStorage.setItem("budget-plan", opts.saved);
    },
  });
  const window = dom.window as unknown as Window & typeof globalThis;
  return { window, document: window.document, errors, clipboard };
}

function control(page: Page, id: string): HTMLInputElement | HTMLSelectElement {
  const el = page.document.getElementById(id);
  if (!(el instanceof page.window.HTMLInputElement || el instanceof page.window.HTMLSelectElement))
    throw new Error(`no control #${id}`);
  return el;
}

function fire(page: Page, el: Element, type: string): void {
  el.dispatchEvent(new page.window.Event(type, { bubbles: true }));
}

function resolve(
  page: Page,
  el: HTMLInputElement | HTMLSelectElement,
  to: number | "min" | "max" | "nudge",
) {
  if (typeof to === "number") return String(to);
  if (el instanceof page.window.HTMLSelectElement)
    return String(to === "min" ? 0 : to === "max" ? el.options.length - 1 : 1);
  const input = el as HTMLInputElement;
  if (to === "min") return input.min;
  if (to === "max") return input.max;
  return String(Number(input.value) + Number(input.step));
}

function click(page: Page, selector: string): void {
  const el = page.document.querySelector(selector);
  if (!(el instanceof page.window.HTMLElement)) throw new Error(`nothing matches ${selector}`);
  el.click();
}

export function act(page: Page, a: Action): void {
  switch (a.kind) {
    case "set": {
      const el = control(page, a.id);
      el.value = resolve(page, el, a.to);
      fire(page, el, "input");
      fire(page, el, "change");
      return;
    }
    case "drag": {
      const el = control(page, a.id);
      el.value = String(a.to);
      fire(page, el, "input");
      return;
    }
    case "release":
      fire(page, control(page, a.id), "change");
      return;
    case "toggle":
      (control(page, a.id) as HTMLInputElement).click();
      return;
    case "preset":
      click(page, `[data-p="${a.index}"]`);
      return;
    case "goal":
      click(page, `[data-g="${a.value}"]`);
      return;
    case "undo":
      click(page, "#undo");
      return;
    case "reset":
      click(page, "#reset");
      return;
  }
}

const text = (page: Page, id: string) => page.document.getElementById(id)?.textContent ?? "";
// jsdom has no layout, so clientWidth is always 0 and every segment gets "tiny". Ignore it.
const cls = (el: Element) => [...el.classList].filter((c) => c !== "tiny").join(" ");

function segments(page: Page, id: string): Segment[] {
  return [...(page.document.getElementById(id)?.children ?? [])].map((el) => {
    const h = el as HTMLElement;
    return {
      t: h.dataset.t ?? "",
      x: h.dataset.x ?? "",
      className: cls(h),
      label: h.getAttribute("aria-label") ?? "",
      html: h.innerHTML,
      width: h.style.width,
    };
  });
}

const pressed = (page: Page, sel: string) =>
  [...page.document.querySelectorAll<HTMLElement>(sel)]
    .filter((b) => b.getAttribute("aria-pressed") === "true")
    .map((b) => b.textContent ?? "");

export function snapshot(page: Page): Snapshot {
  const levers: Record<string, Lever> = {};
  for (const el of page.document.querySelectorAll<HTMLInputElement | HTMLSelectElement>(
    ".lev input, .lev select",
  )) {
    const isBox = el instanceof page.window.HTMLInputElement && el.type === "checkbox";
    levers[el.id] = {
      value: el.value,
      checked: isBox ? (el as HTMLInputElement).checked : null,
      shown: text(page, `${el.id}-v`),
      effect: text(page, `${el.id}-e`),
      note: text(page, `${el.id}-d`),
      valueText: el.getAttribute("aria-valuetext"),
      fill: el.style.getPropertyValue("--fill"),
    };
  }
  const saved = page.window.localStorage.getItem("budget-plan");
  if (saved === null) throw new Error("page did not save its plan");
  return {
    state: JSON.parse(saved),
    headline: text(page, "big"),
    meter: (page.document.getElementById("m") as HTMLElement).style.width,
    split: text(page, "split"),
    spendingTotal: text(page, "sT"),
    revenueTotal: text(page, "rT"),
    spendingBar: segments(page, "sB"),
    revenueBar: segments(page, "rB"),
    levers,
    goalsPressed: pressed(page, "[data-g]"),
    presetsPressed: pressed(page, "[data-p]"),
    undoDisabled: (page.document.getElementById("undo") as HTMLButtonElement).disabled,
  };
}

export async function copyText(page: Page): Promise<string> {
  const before = page.clipboard.length;
  click(page, "#copy");
  for (let i = 0; i < 10 && page.clipboard.length === before; i++)
    await new Promise((r) => setTimeout(r, 0));
  const out = page.clipboard.at(-1);
  if (page.clipboard.length === before || out === undefined) throw new Error("nothing was copied");
  return out;
}

/** Body markup with scripts removed, "tiny" stripped and style attributes normalized via CSSOM. */
function normalizedBody(page: Page): string {
  const body = page.document.body.cloneNode(true) as HTMLElement;
  for (const s of body.querySelectorAll("script")) s.remove();
  for (const el of body.querySelectorAll<HTMLElement>("[class]")) {
    el.classList.remove("tiny");
    if (!el.classList.length) el.removeAttribute("class");
  }
  for (const el of body.querySelectorAll<HTMLElement>("[style]"))
    el.setAttribute("style", el.style.cssText);
  return body.innerHTML;
}

export interface BootSnapshot {
  body: string;
  tooltips: { t: string; x: string; html: string }[];
}

/** The page as first rendered, plus the tooltip each [data-t] element opens. */
export function bootSnapshot(page: Page): BootSnapshot {
  const body = normalizedBody(page);
  const tip = page.document.getElementById("tip") as HTMLElement;
  const tooltips = [...page.document.querySelectorAll<HTMLElement>("[data-t]")].map((el) => {
    el.click();
    const out = {
      t: el.dataset.t ?? "",
      x: el.dataset.x ?? "",
      html: tip.hidden ? "" : tip.innerHTML,
    };
    page.document.dispatchEvent(new page.window.KeyboardEvent("keydown", { key: "Escape" }));
    return out;
  });
  return { body, tooltips };
}
