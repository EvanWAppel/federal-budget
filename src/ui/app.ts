// Wires the page: renders static markup, routes control events through the model's
// reducer, and redraws from view() after every change.
import { levers } from "../data/levers";
import { type Action, boot, copyText, reduce, STORAGE_KEY, type State, view } from "../model";
import { renderBar, renderStatic } from "./render";
import { installTooltip } from "./tooltip";

function need<T extends HTMLElement>(doc: Document, id: string): T {
  const el = doc.getElementById(id);
  if (!el) throw new Error(`missing #${id}`);
  return el as T;
}

/** Storage can be blocked (private mode, sandboxing); the page works without it. */
function load(win: Window): string | null {
  try {
    return win.localStorage.getItem(STORAGE_KEY);
  } catch (err) {
    console.debug("federal-budget: localStorage unavailable", err);
    return null;
  }
}

function save(win: Window, s: State): void {
  try {
    win.localStorage.setItem(STORAGE_KEY, JSON.stringify({ v: s.v, goal: s.goal }));
  } catch (err) {
    console.debug("federal-budget: could not save plan", err);
  }
}

export function mount(doc: Document): void {
  const win = doc.defaultView;
  if (!win) throw new Error("document has no window");
  renderStatic(doc);

  const sB = need(doc, "sB");
  const rB = need(doc, "rB");
  const undo = need<HTMLButtonElement>(doc, "undo");
  const copy = need<HTMLButtonElement>(doc, "copy");
  const big = need(doc, "big");
  const ticks = [...doc.querySelectorAll<HTMLElement>(".scale span")];

  // Hide a label that does not fit its segment; its tooltip still names it. Names may
  // truncate with an ellipsis (v2), but a figure never does: "3…" would misstate 303.
  const figureFits = (d: HTMLElement) => {
    const figure = d.lastChild;
    if (!figure) return true;
    const r = doc.createRange();
    r.selectNodeContents(figure);
    const cs = win.getComputedStyle(d);
    const pad =
      (Number.parseFloat(cs.paddingLeft) || 0) + (Number.parseFloat(cs.paddingRight) || 0);
    return r.getBoundingClientRect().width <= d.clientWidth - pad;
  };
  const trim = () => {
    for (const d of doc.querySelectorAll<HTMLElement>(".bar div")) {
      d.classList.remove("tiny");
      if (d.clientWidth < 34 || d.scrollHeight > d.clientHeight || !figureFits(d))
        d.classList.add("tiny");
    }
  };
  new win.ResizeObserver(trim).observe(sB);
  doc.fonts?.ready.then(trim);

  let s: State = boot(load(win));

  const draw = () => {
    const out = view(s);
    for (const l of levers) {
      const lv = out.levers[l.id];
      if (!lv) throw new Error(`view has no lever ${l.id}`);
      const e = need<HTMLInputElement & HTMLSelectElement>(doc, l.id);
      if (lv.checked !== null) e.checked = lv.checked;
      else e.value = lv.value;
      if (lv.fill !== null) e.style.setProperty("--fill", lv.fill);
      if (lv.valueText !== null) e.setAttribute("aria-valuetext", lv.valueText);
      need(doc, `${l.id}-v`).textContent = lv.shown;
      const d = need(doc, `${l.id}-d`);
      d.textContent = lv.note;
      if (lv.warn !== null) {
        const w = doc.createElement("span");
        w.className = "warn";
        w.textContent = lv.warn;
        if (d.textContent) d.append(". ");
        d.append(w);
      }
      const eff = need(doc, `${l.id}-e`);
      eff.textContent = lv.effect;
      eff.toggleAttribute("data-widen", lv.widens);
    }
    need(doc, "sT").textContent = out.spendingTotal;
    need(doc, "rT").textContent = out.revenueTotal;
    renderBar(sB, out.spendingBar);
    renderBar(rB, out.revenueBar);
    trim();
    // Tick i marks $i trillion on the same scale as the bars.
    ticks.forEach((t, i) => {
      t.style.left = `${(i * 1000 * 100) / out.scale}%`;
    });
    big.textContent = out.headline;
    big.toggleAttribute("data-met", out.met);
    need(doc, "m").style.width = out.meter;
    need(doc, "split").textContent = out.split;
    for (const b of doc.querySelectorAll<HTMLElement>("[data-g]"))
      b.setAttribute("aria-pressed", String(Number(b.dataset.g) === out.goal));
    for (const b of doc.querySelectorAll<HTMLElement>("[data-p]"))
      b.setAttribute("aria-pressed", String(out.presetsPressed.includes(Number(b.dataset.p))));
    undo.disabled = out.undoDisabled;
    save(win, s);
  };
  const dispatch = (a: Action) => {
    s = reduce(s, a);
    draw();
  };

  for (const l of levers) {
    const e = need<HTMLInputElement & HTMLSelectElement>(doc, l.id);
    e.addEventListener("input", () =>
      dispatch({ type: "input", id: l.id, value: l.control === "check" ? +e.checked : +e.value }),
    );
    e.addEventListener("change", () => {
      s = reduce(s, { type: "release", id: l.id });
    });
  }
  need(doc, "pre").addEventListener("click", (e) => {
    const b = (e.target as Element).closest<HTMLElement>("[data-p]");
    if (b) dispatch({ type: "preset", index: Number(b.dataset.p) });
  });
  need(doc, "goals").addEventListener("click", (e) => {
    const b = (e.target as Element).closest<HTMLElement>("[data-g]");
    if (b) dispatch({ type: "goal", goal: Number(b.dataset.g) });
  });
  undo.addEventListener("click", () => dispatch({ type: "undo" }));
  need(doc, "reset").addEventListener("click", () => dispatch({ type: "reset" }));
  copy.addEventListener("click", async () => {
    // Build the text first: a bug here must surface, not read as a blocked clipboard.
    const text = copyText(s.v);
    let m = "Copied";
    try {
      await win.navigator.clipboard.writeText(text);
    } catch (err) {
      console.debug("federal-budget: clipboard write refused", err);
      m = "Copy was blocked";
    }
    copy.textContent = m;
    setTimeout(() => {
      copy.textContent = "Copy my plan";
    }, 1800);
  });

  installTooltip(doc);
  draw();
}
