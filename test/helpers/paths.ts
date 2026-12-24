import { fileURLToPath } from "node:url";

export const root = fileURLToPath(new URL("../../", import.meta.url));
export const legacyPath = fileURLToPath(new URL("../../legacy/index.html", import.meta.url));
