import { describe, expect, test } from "bun:test";
import {
  freshVerificationUsage,
  manilaDayKey,
  millisecondsUntilNextManilaDay,
  parseVerificationUsage,
  tryConsumeAssistantTurn,
} from "../src/lib/verification-quota";

describe("SURI demo verification limits", () => {
  test("uses the Philippine calendar day, including the midnight rollover", () => {
    expect(manilaDayKey(new Date("2026-12-24T15:59:59.000Z"))).toBe("2026-12-24");
    expect(manilaDayKey(new Date("2026-12-24T16:00:00.000Z"))).toBe("2026-12-25");
  });

  test("resets usage when the Manila calendar day changes", () => {
    const old = JSON.stringify({ dayKey: "2026-12-23", tier: "paid-demo", used: 99 });
    expect(parseVerificationUsage(old, "2026-12-24")).toEqual(freshVerificationUsage("2026-12-24"));
  });

  test("schedules the visible count to reset at Manila midnight", () => {
    expect(millisecondsUntilNextManilaDay(new Date("2026-12-24T15:59:30.000Z"))).toBe(30_000);
    expect(millisecondsUntilNextManilaDay(new Date("2026-12-24T16:00:00.000Z"))).toBe(86_400_000);
  });

  test("allows exactly five basic official outputs per day", () => {
    const fifth = tryConsumeAssistantTurn({ dayKey: "2026-12-24", tier: "basic", used: 4 }, true);
    expect(fifth).toEqual({ allowed: true, counted: true, usage: { dayKey: "2026-12-24", tier: "basic", used: 5 } });
    expect(tryConsumeAssistantTurn(fifth.usage, true)).toEqual({ allowed: false, counted: true, usage: fifth.usage });
  });

  test("allows exactly one hundred paid-simulation official outputs per day", () => {
    const hundredth = tryConsumeAssistantTurn({ dayKey: "2026-12-24", tier: "paid-demo", used: 99 }, true);
    expect(hundredth).toEqual({ allowed: true, counted: true, usage: { dayKey: "2026-12-24", tier: "paid-demo", used: 100 } });
    expect(tryConsumeAssistantTurn(hundredth.usage, true)).toEqual({ allowed: false, counted: true, usage: hundredth.usage });
  });

  test("does not consume an official report for casual replies or clarification questions", () => {
    const usage = { dayKey: "2026-12-24", tier: "basic" as const, used: 5 };
    expect(tryConsumeAssistantTurn(usage, false)).toEqual({ allowed: true, counted: false, usage });
  });
});