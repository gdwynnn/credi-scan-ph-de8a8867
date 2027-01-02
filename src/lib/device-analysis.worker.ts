import { extractFeatures, type NlpFeatures } from "./nlp-features";

const workerScope = self as unknown as {
  onmessage: ((event: MessageEvent<string>) => void) | null;
  postMessage: (message: NlpFeatures) => void;
};

workerScope.onmessage = (event) => {
  workerScope.postMessage(extractFeatures(event.data));
};