// Renders public/og.png, the 1200×630 social preview, from the page's own numbers.
// Run once after a figure changes: node scripts/og-image.ts
// Text uses system fonts (resvg can't read Fontsource's woff2), so output can differ by
// machine; look at the PNG before committing. resvg ships per-platform binaries: if it
// fails to load, Node and the installed binary disagree on architecture.
import { writeFileSync } from "node:fs";
import { Resvg } from "@resvg/resvg-js";
import { RV, SP } from "../src/data/baseline.ts";
import { tr } from "../src/format.ts";

const W = 1200;
const H = 630;
const pad = 72;
const barW = W - 2 * pad;
const rev = (RV / SP) * barW;
// The v2 console palette (D-012, D-013), dark variant.
const bg = "#0b0e11";
const panel = "#11161b";
const line = "#1f262d";
const ink = "#e8ecef";
const dim = "#808b95";
const seg = "#2b343d";
const segTop = "#46525d";
const amber = "#ffc94a";
const display = "Helvetica Neue Condensed Bold, Helvetica Neue, Arial Narrow, sans-serif";
const mono = "Menlo, SF Mono, Courier New, monospace";

const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">
  <rect width="${W}" height="${H}" fill="${bg}"/>
  <circle cx="${pad + 5}" cy="92" r="6" fill="${amber}"/>
  <text x="${pad + 22}" y="98" font-family="${mono}" font-size="18" letter-spacing="3" fill="${dim}">FISCAL 2026 · FEDERAL BUDGET</text>
  <text x="${pad}" y="186" font-family="${display}" font-weight="700" font-stretch="condensed" font-size="80" fill="${ink}">TO BALANCE THE BUDGET,</text>
  <text x="${pad}" y="266" font-family="${display}" font-weight="700" font-stretch="condensed" font-size="80" fill="${ink}">FIND <tspan fill="${amber}">${tr(SP - RV).toUpperCase()}</tspan> A YEAR</text>
  <rect x="${pad - 20}" y="318" width="${barW + 40}" height="236" rx="6" fill="${panel}" stroke="${line}"/>
  <text x="${pad}" y="358" font-family="${mono}" font-size="18" letter-spacing="2" fill="${dim}">SPENDING  <tspan fill="${ink}" font-weight="700">${tr(SP)}</tspan></text>
  <rect x="${pad}" y="372" width="${barW}" height="56" fill="${seg}"/>
  <rect x="${pad}" y="372" width="${barW}" height="2" fill="${segTop}"/>
  <text x="${pad}" y="466" font-family="${mono}" font-size="18" letter-spacing="2" fill="${dim}">REVENUE  <tspan fill="${ink}" font-weight="700">${tr(RV)}</tspan></text>
  <rect x="${pad}" y="480" width="${rev - 2}" height="56" fill="${seg}"/>
  <rect x="${pad}" y="480" width="${rev - 2}" height="2" fill="${segTop}"/>
  <rect x="${pad + rev}" y="480" width="${barW - rev}" height="56" fill="${amber}"/>
  <text x="${pad + rev + 14}" y="516" font-family="${mono}" font-weight="700" font-size="22" letter-spacing="1" fill="#1b1400">DEFICIT</text>
</svg>`;

const png = new Resvg(svg, {
  fitTo: { mode: "width", value: W },
  font: { loadSystemFonts: true, defaultFontFamily: "Helvetica Neue" },
})
  .render()
  .asPng();
writeFileSync(new URL("../public/og.png", import.meta.url), png);
console.log(`wrote public/og.png, ${png.length} bytes`);
