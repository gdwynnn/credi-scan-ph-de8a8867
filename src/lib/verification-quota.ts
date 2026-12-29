import { useEffect, useState } from "react";

export type VerificationTier = "basic" | "paid-demo";

export interface VerificationUsage {
  dayKey: string;
  tier: VerificationTier;
  used: number;
}

export const VERIFICATION_LIMITS: Record<VerificationTier, number> = {
  basic: 5,
  "paid-demo": 100,
};

const STORAGE_KEY = "suri.verification-demo.v1";
const CHANGE_EVENT = "suri:verification-usage-changed";

export function manilaDayKey(date: Date): string {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Manila",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(date);
  const values = new Map(parts.map((part) => [part.type, part.value]));
  return `${values.get("year") ?? "0000"}-${values.get("month") ?? "00"}-${values.get("day") ?? "00"}`;
}

export function millisecondsUntilNextManilaDay(date: Date): number {
  const [yearText = "0", monthText = "1", dayText = "1"] = manilaDayKey(date).split("-");
  const tomorrow = new Date(Date.UTC(Number(yearText), Number(monthText) - 1, Number(dayText) + 1))
    .toISOString()
    .slice(0, 10);
  return Math.max(0, Date.parse(`${tomorrow}T00:00:00+08:00`) - date.getTime());
}

export function freshVerificationUsage(dayKey: string): VerificationUsage {
  return { dayKey, tier: "basic", used: 0 };
}

export function parseVerificationUsage(raw: string | null, dayKey: string): VerificationUsage {
  if (!raw) return freshVerificationUsage(dayKey);
  try {
    const saved: unknown = JSON.parse(raw);
    if (!saved || typeof saved !== "object") return freshVerificationUsage(dayKey);
    const value = saved as Record<string, unknown>;
    if (value["dayKey"] !== dayKey) return freshVerificationUsage(dayKey);
    const tier = value["tier"];
    const used = value["used"];
    if ((tier !== "basic" && tier !== "paid-demo") || typeof used !== "number" || !Number.isInteger(used) || used < 0) {
      return freshVerificationUsage(dayKey);
    }
    return { dayKey, tier, used };
  } catch {
    return freshVerificationUsage(dayKey);
  }
}

export function tryConsumeVerification(usage: VerificationUsage): {
  allowed: boolean;
  usage: VerificationUsage;
} {
  if (usage.used >= VERIFICATION_LIMITS[usage.tier]) return { allowed: false, usage };
  return { allowed: true, usage: { ...usage, used: usage.used + 1 } };
}

export function tryConsumeAssistantTurn(usage: VerificationUsage, hasOfficialAnalysis: boolean): {
  allowed: boolean;
  counted: boolean;
  usage: VerificationUsage;
} {
  if (!hasOfficialAnalysis) return { allowed: true, counted: false, usage };
  return { ...tryConsumeVerification(usage), counted: true };
}

function readUsage(): VerificationUsage {
  const dayKey = manilaDayKey(new Date());
  if (typeof window === "undefined") return freshVerificationUsage(dayKey);
  try {
    return parseVerificationUsage(window.localStorage.getItem(STORAGE_KEY), dayKey);
  } catch {
    return freshVerificationUsage(dayKey);
  }
}

function writeUsage(usage: VerificationUsage): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(usage));
    window.dispatchEvent(new Event(CHANGE_EVENT));
  } catch {
    // Keep the demo usable when browser storage is disabled; the counter will reset on reload.
  }
}

export function selectVerificationTier(tier: VerificationTier): VerificationUsage {
  const usage = { ...readUsage(), tier };
  writeUsage(usage);
  return usage;
}

export function recordAssistantTurn(hasOfficialAnalysis: boolean): {
  allowed: boolean;
  counted: boolean;
  usage: VerificationUsage;
} {
  const result = tryConsumeAssistantTurn(readUsage(), hasOfficialAnalysis);
  if (result.allowed && result.counted) writeUsage(result.usage);
  return result;
}

export function useVerificationUsage(): VerificationUsage {
  const [usage, setUsage] = useState<VerificationUsage>(() => freshVerificationUsage("loading"));

  useEffect(() => {
    let resetTimer: number | undefined;
    const sync = () => {
      setUsage(readUsage());
      if (resetTimer !== undefined) window.clearTimeout(resetTimer);
      resetTimer = window.setTimeout(sync, millisecondsUntilNextManilaDay(new Date()) + 250);
    };
    sync();
    window.addEventListener("storage", sync);
    window.addEventListener(CHANGE_EVENT, sync);
    return () => {
      if (resetTimer !== undefined) window.clearTimeout(resetTimer);
      window.removeEventListener("storage", sync);
      window.removeEventListener(CHANGE_EVENT, sync);
    };
  }, []);

  return usage;
}