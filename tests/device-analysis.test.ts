import { describe, expect, test } from "bun:test";
import { analyzeOnDevice } from "../src/lib/device-analysis";
import { extractFeatures } from "../src/lib/nlp-features";
import { parseVerificationMode } from "../src/lib/verification-mode";

describe("hybrid local analysis", () => {
  test("returns the same supplemental text signals without producing a verdict", async () => {
    const text = "SHOCKING! Share this now? The official report is available.";
    const local = await analyzeOnDevice(text);

    expect(local.features).toEqual(extractFeatures(text));
    expect(local.execution).toBe("main-thread fallback");
    expect(Object.keys(local)).not.toContain("verdict");
  });

  test("recognizes the hybrid mode and safely defaults invalid saved values to cloud", () => {
    expect(parseVerificationMode("hybrid-local")).toBe("hybrid-local");
    expect(parseVerificationMode("unexpected-value")).toBe("cloud");
    expect(parseVerificationMode(null)).toBe("cloud");
  });
});