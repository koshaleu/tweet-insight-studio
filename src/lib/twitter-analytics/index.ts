export * from "./types";
export { normalizeAll, normalizePost } from "./normalize";
export { score } from "./scores";
export { classify } from "./classify";
export { toCSV, postsToCSV, download } from "./export";

import { normalizeAll } from "./normalize";
import { score } from "./scores";
import type { AnalyticsResult } from "./types";

export function analyze(raw: unknown): { result: AnalyticsResult; skipped: number } {
  const { posts, skipped } = normalizeAll(raw);
  const result = score(posts);
  if (skipped > 0) {
    result.summary.warnings.push(`Skipped ${skipped} malformed posts.`);
  }
  return { result, skipped };
}
