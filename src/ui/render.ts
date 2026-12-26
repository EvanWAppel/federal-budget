// Static markup, ported from the legacy page's templates. Strings are the app's own data,
// never user input. Widths are set through the CSSOM, never as inline style markup (D-006).
import { definitions } from "../data/definitions";
import { type Lever, lever, policies, programs, rate, taxes } from "../data/levers";
import { presets } from "../data/presets";
import { footnote, sources } from "../data/sources";
import { f } from "../format";
import { type PanelRow, panels, type Segment } from "../model";

const byId = (doc: Document, id: string): HTMLElement => {
  const el = doc.getElementById(id);
  if (!el) throw new Error(`missing #${id}`);
  return el;
};

/** Footnote superscripts for a list of source keys, in footnote order. */
export const ref = (keys: readonly string[]): string =>
  `<sup>${[...keys]
    .sort((a, b) => footnote(a) - footnote(b))
    .map(
      (k) => `<a href="#fn-${footnote(k)}" aria-label="Footnote ${footnote(k)}">${footnote(k)}</a>`,
    )
    .join(" ")}</sup>`;

export const term = (id: string, label: string): string =>
  `<span role="button" tabindex="0" class="term" data-t="${id}" aria-describedby="tip">${label}</span>`;

const def = (id: string) => {
  const d = definitions[id];
  if (!d) throw new Error(`no definition for ${id}`);
  return d;
};

function row(l: Lever): string {
  const now = l.kind === "program" ? `$${f(l.amt ?? 0)}B` : l.now;
  const n = now && !l.flat ? ` <span class="now">${now}</span>` : "";
  const box =
    l.control === "check" ? `<input type="checkbox" id="${l.id}" aria-label="${l.name}">` : "";
  const label = l.flat ? `<span>${l.flat}</span>` : term(l.id, l.name) + ref(def(l.id).sources);
  const control =
    l.control === "select"
      ? `<select id="${l.id}" aria-label="${l.name}">${l.opts.map((o, i) => `<option value="${i}">${o[0]}</option>`).join("")}</select>`
      : l.control === "check"
        ? ""
        : `<input type="range" id="${l.id}" aria-label="${l.flat || l.name}" min="${l.min}" max="${l.max}" step="${l.step}">`;
  return `<div class="lev${l.kind === "policy" || l.flat ? " pol" : ""}"><div class="t"><span>${box}${label}${n}</span><span class="val" id="${l.id}-v"></span><span class="eff" id="${l.id}-e"></span></div>${control}<div class="say" id="${l.id}-d"></div></div>`;
}

/** Fill in every static part of the page: lever rows, terms, footnotes, presets, panels. */
export function renderStatic(doc: Document): void {
  byId(doc, "E").innerHTML = ["ss", "mc"]
    .map((i) => {
      const l = lever(i);
      return (
        `<div class="grp">${term(i, l.name)}${ref(def(i).sources)} <span class="now">$${f(l.amt ?? 0)}B</span></div>` +
        policies
          .filter((p) => p.group === i)
          .map(row)
          .join("") +
        row(l)
      );
    })
    .join("");
  byId(doc, "S").innerHTML = programs
    .filter((l) => !l.flat)
    .map(row)
    .join("");
  byId(doc, "R").innerHTML = taxes.map(row).join("");
  byId(doc, "I").innerHTML = row(rate);

  for (const e of doc.querySelectorAll<HTMLElement>("[data-d]")) {
    const k = e.dataset.d ?? "";
    e.outerHTML = term(k, e.textContent ?? "") + (e.closest(".cap") ? "" : ref(def(k).sources));
  }
  for (const e of doc.querySelectorAll<HTMLElement>("[data-c]"))
    e.outerHTML = ref((e.dataset.c ?? "").split(","));

  byId(doc, "fn").innerHTML = sources
    .map((s, i) => `<li id="fn-${i + 1}">${s.publisher}, <a href="${s.url}">${s.title}</a></li>`)
    .join("");
  byId(doc, "pre").insertAdjacentHTML(
    "beforeend",
    presets.map((p, i) => `<button data-p="${i}">${p.name}</button>`).join(""),
  );

  const p = panels();
  renderRows(byId(doc, "Z"), p.eliminate);
  renderRows(byId(doc, "Y"), p.reforms);
  byId(doc, "A").innerHTML = p.alone
    .map(
      ([t, d]) =>
        `<div><dt>${t}</dt><dd${/^Impossible/.test(d) ? ' class="no"' : ""}>${d}</dd></div>`,
    )
    .join("");
}

function renderRows(host: HTMLElement, rows: readonly PanelRow[]): void {
  host.innerHTML = rows
    .map(
      (r) =>
        `<div class="hb"><span>${r.label}</span><span class="track"><i></i></span><span>${r.shown}</span></div>`,
    )
    .join("");
  host.querySelectorAll<HTMLElement>(".track i").forEach((bar, i) => {
    bar.style.width = rows[i]?.width ?? "0%";
  });
}

/** Replace a bar's segments. Attribute order matches legacy's markup. */
export function renderBar(host: HTMLElement, segments: readonly Segment[]): void {
  const doc = host.ownerDocument;
  host.replaceChildren(
    ...segments.map((s) => {
      const el = doc.createElement("div");
      el.setAttribute("class", s.className);
      el.dataset.t = s.t;
      el.dataset.x = s.x;
      el.tabIndex = 0;
      el.setAttribute("aria-label", s.label);
      el.style.width = s.width;
      el.innerHTML = s.html;
      return el;
    }),
  );
}
