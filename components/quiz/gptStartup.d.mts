import type { GoogleTag } from "./gpt";

export function queueGptAd(tag: GoogleTag, run: () => void, onUnavailable?: () => void, waitMs?: number): () => void;
