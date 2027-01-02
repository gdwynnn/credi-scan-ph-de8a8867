import { useEffect, useState } from "react";

export type VerificationMode = "cloud" | "hybrid-local";

const STORAGE_KEY = "suri.verification-mode.v1";
const CHANGE_EVENT = "suri:verification-mode-changed";

export function parseVerificationMode(value: string | null): VerificationMode {
  return value === "hybrid-local" ? "hybrid-local" : "cloud";
}

export function readVerificationMode(): VerificationMode {
  if (typeof window === "undefined") return "cloud";
  try {
    return parseVerificationMode(window.localStorage.getItem(STORAGE_KEY));
  } catch {
    return "cloud";
  }
}

export function selectVerificationMode(mode: VerificationMode): VerificationMode {
  if (typeof window === "undefined") return mode;
  try {
    window.localStorage.setItem(STORAGE_KEY, mode);
  } catch {
    // Keep the current tab usable when browser storage is disabled.
  }
  window.dispatchEvent(new Event(CHANGE_EVENT));
  return mode;
}

export function useVerificationMode(): VerificationMode {
  const [mode, setMode] = useState<VerificationMode>("cloud");

  useEffect(() => {
    const sync = () => setMode(readVerificationMode());
    sync();
    window.addEventListener("storage", sync);
    window.addEventListener(CHANGE_EVENT, sync);
    return () => {
      window.removeEventListener("storage", sync);
      window.removeEventListener(CHANGE_EVENT, sync);
    };
  }, []);

  return mode;
}