// Golden-master harness (D-002). Drives a booted page the way a reader would and records
// what it shows.
//
// Boot contract for any page under test (G5 included): pass bootPage() a complete HTML
// document whose app code runs as a *classic inline script*. jsdom does not execute
// <script type="module">, so the TS build is bundled to one IIFE and inlined for tests.
// That keeps the two guarantees every scenario relies on: a fresh window (and so fresh
// localStorage) per boot, and uncaught script errors collected in page.errors.
//
// Known jsdom limits, accepted: no layout (rects are 0, so tooltip position is constant and
// bar labels all get "tiny"); :focus-visible never matches (focus-shown tooltips are unit-
// tested in G5 instead); CSSOM rounds percentages to 4 decimals when normalizing styles.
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
  tip: string;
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
export type ClipboardMode = "accept" | "reject";

export function installStubs(
  window: Window & typeof globalThis,
  clipboard: string[],
  mode: ClipboardMode = "accept",
): void {
  window.ResizeObserver = class {
    observe() {}
    unobserve() {}
    disconnect() {}
  };
  Object.defineProperty(window.navigator, "clipboard", {
    configurable: true,
    value: {
      writeText: async (text: string) => {
        if (mode === "reject") throw new window.DOMException("blocked", "NotAllowedError");
        clipboard.push(text);
      },
    },
  });
}

export interface BootOptions {
  saved?: string;
  clipboard?: ClipboardMode;
  /** "blocked": every localStorage access throws, as in some private modes. */
  storage?: "blocked";
}

export function bootLegacy(opts: BootOptions = {}): Page {
  return bootPage(readFileSync(legacyPath, "utf8"), opts);
}

export function bootPage(html: string, opts: BootOptions = {}): Page {
  const errors: string[] = [];
  const clipboard: string[] = [];
  const virtualConsole = new VirtualConsole();
  virtualConsole.on("jsdomError", (e) => errors.push(e.stack ?? e.message));
  const dom = new JSDOM(html, {
    url: URL,
    runScripts: "dangerously",
    pretendToBeVisual: true,
    virtualConsole,
    beforeParse(window) {
      const w = window as unknown as Window & typeof globalThis;
      installStubs(w, clipboard, opts.clipboard);
      if (opts.storage === "blocked")
        Object.defineProperty(w, "localStorage", {
          configurable: true,
          get() {
            throw new w.DOMException("denied", "SecurityError");
          },
        });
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

/** jsdom doesn't snap range values to the step grid the way a browser does, so refuse them. */
function onStep(page: Page, el: HTMLInputElement | HTMLSelectElement, value: string): void {
  if (!(el instanceof page.window.HTMLInputElement) || el.type !== "range") return;
  const k = (Number(value) - Number(el.min)) / Number(el.step);
  if (Math.abs(k - Math.round(k)) > 1e-9)
    throw new Error(`#${el.id}: ${value} is off the ${el.step} step from ${el.min}`);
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
      const value = resolve(page, el, a.to);
      onStep(page, el, value);
      el.value = value;
      fire(page, el, "input");
      fire(page, el, "change");
      return;
    }
    case "drag": {
      const el = control(page, a.id);
      onStep(page, el, String(a.to));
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

/** Open the tooltip an element shows on click, read it, close it with Escape. */
function tipFor(page: Page, el: HTMLElement): string {
  el.click();
  const tip = page.document.getElementById("tip") as HTMLElement;
  const html = tip.hidden ? "" : tip.innerHTML;
  page.document.dispatchEvent(new page.window.KeyboardEvent("keydown", { key: "Escape" }));
  return html;
}

function segments(page: Page, id: string): Segment[] {
  return [...(page.document.getElementById(id)?.children ?? [])].map((el) => {
    const h = el as HTMLElement;
    return {
      tip: tipFor(page, h),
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
      note: page.document.getElementById(`${el.id}-d`)?.innerHTML ?? "",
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

/**
 * The page's reading text with every whitespace run removed, so layout markup can change
 * freely (D-012). Scripts, the tooltip host and [data-deco] decoration are left out.
 */
function readingText(page: Page): string {
  const body = page.document.body.cloneNode(true) as HTMLElement;
  for (const el of body.querySelectorAll("script, #tip, [data-deco]")) el.remove();
  return (body.textContent ?? "").replace(/\s+/g, "");
}

export interface Hook {
  key: string;
  role: string | null;
  tabindex: string | null;
  label: string | null;
  describedby: string | null;
  term: boolean;
}

/** Attributes assistive tech and the app rely on, which the reading text can't show. */
function hooks(page: Page): Hook[] {
  const doc = page.document;
  const hook = (key: string, el: Element): Hook => ({
    key,
    role: el.getAttribute("role"),
    tabindex: el.getAttribute("tabindex"),
    label: el.getAttribute("aria-label"),
    describedby: el.getAttribute("aria-describedby"),
    term: el.classList.contains("term"),
  });
  return [
    ...[...doc.querySelectorAll("[data-t]")].map((el) =>
      hook(
        `${el.classList.contains("term") ? "term" : "segment"}:${(el as HTMLElement).dataset.t}`,
        el,
      ),
    ),
    ...[...doc.querySelectorAll(".lev input, .lev select")].map((el) =>
      hook(`control:${el.id}`, el),
    ),
    ...[...doc.querySelectorAll("a[href]")].map((el) =>
      hook(`link:${el.getAttribute("href")}`, el),
    ),
    ...[...doc.querySelectorAll("#fn [id]")].map((el) => hook(`target:${el.id}`, el)),
  ];
}

export interface BootSnapshot {
  text: string;
  links: { href: string; text: string }[];
  hooks: Hook[];
  tooltips: { t: string; x: string; html: string }[];
}

/** The page as first rendered: its text, every link, and the tooltip each [data-t] opens. */
export function bootSnapshot(page: Page): BootSnapshot {
  const text = readingText(page);
  const links = [...page.document.querySelectorAll<HTMLAnchorElement>("a[href]")].map((a) => ({
    href: a.getAttribute("href") ?? "",
    text: (a.textContent ?? "").trim(),
  }));
  const tooltips = [...page.document.querySelectorAll<HTMLElement>("[data-t]")].map((el) => ({
    t: el.dataset.t ?? "",
    x: el.dataset.x ?? "",
    html: tipFor(page, el),
  }));
  return { text, links, hooks: hooks(page), tooltips };
}

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

/** The copy button's label right after a copy, and after its 1.8 s reset. */
export async function copyFeedback(page: Page): Promise<{ during: string; after: string }> {
  click(page, "#copy");
  await sleep(20);
  const during = text(page, "copy");
  await sleep(1850);
  return { during, after: text(page, "copy") };
}

export interface TraceStep {
  step: string;
  hidden: boolean;
  title: string;
  left: string;
  top: string;
}

/** Tooltip behavior under hover, touch, pin, keyboard, scroll and hovering the tip itself. */
export async function tooltipTrace(page: Page): Promise<TraceStep[]> {
  const { document: doc, window: w } = page;
  const tip = doc.getElementById("tip") as HTMLElement;
  const term = doc.querySelector<HTMLElement>(".term");
  const seg = doc.querySelector<HTMLElement>("#sB [data-t]");
  const away = doc.querySelector<HTMLElement>("main");
  if (!term || !seg || !away) throw new Error("no term, bar segment or main to trace");
  const over = (el: Element, pointerType = "mouse") =>
    el.dispatchEvent(new w.PointerEvent("pointerover", { bubbles: true, pointerType }));
  const key = (el: Element, k: string) =>
    el.dispatchEvent(new w.KeyboardEvent("keydown", { key: k, bubbles: true }));
  const out: TraceStep[] = [];
  const rec = (step: string) =>
    out.push({
      step,
      hidden: tip.hidden === true,
      title: tip.hidden ? "" : (tip.querySelector("b")?.textContent ?? ""),
      left: tip.style.left,
      top: tip.style.top,
    });

  over(term);
  rec("hover term");
  over(away);
  rec("hover away, at once");
  await sleep(260);
  rec("hover away, after delay");
  over(term, "touch");
  rec("touch hover term");
  term.click();
  over(away);
  await sleep(260);
  rec("click term, hover away, after delay");
  key(doc.body, "Escape");
  rec("Escape");
  key(term, "Enter");
  rec("Enter on term");
  w.dispatchEvent(new w.Event("scroll"));
  rec("scroll");
  seg.click();
  rec("click bar segment");
  away.click();
  rec("click elsewhere");
  over(term);
  over(tip);
  await sleep(260);
  rec("hover term then tip, after delay");
  return out;
}
