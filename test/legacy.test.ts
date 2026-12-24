import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { legacyPath } from "./helpers/paths";

// The legacy page is the golden-master oracle (D-002). If this fails, someone edited it.
const LEGACY_SHA256 = "1a368dad20faeb908620f4ab2f8c9cb0ac33bdc3eefc44874bb8d0660f22de03";

describe("legacy oracle", () => {
  it("is byte-for-byte the imported artifact", () => {
    const hash = createHash("sha256").update(readFileSync(legacyPath)).digest("hex");
    expect(hash).toBe(LEGACY_SHA256);
  });
});
