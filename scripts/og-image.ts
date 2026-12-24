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
const ink = "#101418";
const seg = "#52606d";
const y = "#ffd84a";
const font = "Helvetica Neue, Helvetica, Arial, sans-serif";

const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">
  <rect width="${W}" height="${H}" fill="#fff"/>
  <text x="${pad}" y="140" font-family="${font}" font-weight="800" font-size="68" fill="${ink}" letter-spacing="-1.4">To balance the budget,</text>
  <text x="${pad}" y="222" font-family="${font}" font-weight="800" font-size="68" fill="${ink}" letter-spacing="-1.4">find ${tr(SP - RV)} a year</text>
  <text x="${pad}" y="318" font-family="${font}" font-weight="600" font-size="26" fill="${ink}">Spending · ${tr(SP)}</text>
  <rect x="${pad}" y="334" width="${barW}" height="64" fill="${seg}"/>
  <text x="${pad}" y="446" font-family="${font}" font-weight="600" font-size="26" fill="${ink}">Revenue · ${tr(RV)}</text>
  <rect x="${pad}" y="462" width="${rev - 4}" height="64" fill="${seg}"/>
  <rect x="${pad + rev}" y="462" width="${barW - rev}" height="64" fill="${y}"/>
  <text x="${pad + rev + 16}" y="504" font-family="${font}" font-weight="800" font-size="28" fill="${ink}">Deficit</text>
  <rect x="0" y="${H - 10}" width="${W}" height="10" fill="${ink}"/>
</svg>`;

const png = new Resvg(svg, {
  fitTo: { mode: "width", value: W },
  font: { loadSystemFonts: true, defaultFontFamily: "Helvetica" },
})
  .render()
  .asPng();
writeFileSync(new URL("../public/og.png", import.meta.url), png);
console.log(`wrote public/og.png, ${png.length} bytes`);
