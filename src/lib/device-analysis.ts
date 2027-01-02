import { extractFeatures, type NlpFeatures } from "./nlp-features";

export interface DeviceAnalysis {
  features: NlpFeatures;
  elapsedMs: number;
  execution: "worker" | "main-thread fallback";
}

export function analyzeOnDevice(text: string): Promise<DeviceAnalysis> {
  const startedAt = performance.now();
  const fallback = (): DeviceAnalysis => ({
    features: extractFeatures(text),
    elapsedMs: Math.max(0, performance.now() - startedAt),
    execution: "main-thread fallback",
  });

  if (typeof window === "undefined" || typeof Worker === "undefined") return Promise.resolve(fallback());

  return new Promise((resolve) => {
    let worker: Worker;
    try {
      worker = new Worker(new URL("./device-analysis.worker.ts", import.meta.url), { type: "module" });
    } catch {
      resolve(fallback());
      return;
    }

    let settled = false;
    const finish = (result: DeviceAnalysis) => {
      if (settled) return;
      settled = true;
      window.clearTimeout(timeoutId);
      worker.terminate();
      resolve(result);
    };
    const timeoutId = window.setTimeout(() => finish(fallback()), 10_000);

    worker.onmessage = (event: MessageEvent<NlpFeatures>) => {
      finish({
        features: event.data,
        elapsedMs: Math.max(0, performance.now() - startedAt),
        execution: "worker",
      });
    };
    worker.onerror = () => finish(fallback());

    try {
      worker.postMessage(text);
    } catch {
      finish(fallback());
    }
  });
}