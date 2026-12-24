// Definitions: hover, focus or tap; stays open while the pointer is on it; Esc closes.
// Ported from the legacy page; the _tooltip-trace golden pins its behaviour.
import { definitions } from "../data/definitions";
import { footnote, sources } from "../data/sources";

export function installTooltip(doc: Document): void {
  const win = doc.defaultView;
  const tip = doc.getElementById("tip");
  if (!win || !tip) throw new Error("tooltip needs a window and #tip");
  let anchor: HTMLElement | null = null;
  let timer: ReturnType<typeof setTimeout> | undefined;
  let pin = false;

  const hide = () => {
    tip.hidden = true;
    anchor = null;
    pin = false;
  };
  const show = (e: HTMLElement) => {
    clearTimeout(timer);
    if (anchor === e) return;
    pin = false;
    anchor = e;
    const d = definitions[e.dataset.t ?? ""];
    if (!d) throw new Error(`no definition for ${e.dataset.t}`);
    const cites = d.sources
      .map((k) => {
        const n = footnote(k);
        const s = sources[n - 1];
        if (!s) throw new Error(`no source for footnote ${n}`);
        return `<a href="${s.url}">${s.publisher}</a> [${n}]`;
      })
      .join(", ");
    tip.innerHTML = `<b>${d.title}${e.dataset.x ? ` · ${e.dataset.x}` : ""}</b>${d.text}<small>Sources: ${cites}</small>`;
    tip.hidden = false;
    const b = e.getBoundingClientRect();
    const w = tip.offsetWidth;
    const h = tip.offsetHeight;
    tip.style.left = `${Math.max(12, Math.min(b.left, win.innerWidth - w - 12))}px`;
    tip.style.top = `${b.bottom + h + 8 < win.innerHeight || b.top < h + 8 ? b.bottom + 4 : b.top - h - 4}px`;
  };
  const later = () => {
    clearTimeout(timer);
    if (!pin) timer = setTimeout(hide, 220);
  };
  const hit = (e: Event): HTMLElement | null =>
    e.target instanceof win.Element ? e.target.closest<HTMLElement>("[data-t]") : null;
  const inTip = (e: Event) => e.target instanceof win.Node && tip.contains(e.target);

  doc.addEventListener("pointerover", (e) => {
    if (e.pointerType === "touch") return;
    const t = hit(e);
    if (t) show(t);
    else if (inTip(e)) clearTimeout(timer);
    else if (anchor) later();
  });
  doc.addEventListener("focusin", (e) => {
    const t = hit(e);
    if (t?.matches(":focus-visible")) show(t);
    else if (anchor && !inTip(e) && !t) hide();
  });
  doc.addEventListener("click", (e) => {
    const t = hit(e);
    if (t) {
      show(t);
      pin = true;
    } else if (!inTip(e)) hide();
  });
  doc.addEventListener("keydown", (e) => {
    const t = hit(e);
    if (e.key === "Escape") hide();
    else if ((e.key === "Enter" || e.key === " ") && t) {
      e.preventDefault();
      show(t);
    }
  });
  win.addEventListener(
    "scroll",
    () => {
      if (anchor) hide();
    },
    { passive: true },
  );
}
