export * from "./types";
export { normalizeAll, normalizePost } from "./normalize";
export { score, scorePerAccount } from "./scores";
export { classify } from "./classify";
export { reuseRecommendation } from "./reuse";
export { classifyContent, HOOK_TYPES, FORMAT_TYPES, CONTENT_JOBS } from "./classify-content";
export { toCSV, postsToCSV, download } from "./export";

import { normalizeAll } from "./normalize";
import { score, scorePerAccount } from "./scores";
import type { AnalyticsResult } from "./types";

export function analyze(
  raw: unknown,
  opts: { scope?: "global" | "per_account" } = {},
): { result: AnalyticsResult; skipped: number; duplicates: number } {
  const { posts, skipped, duplicates } = normalizeAll(raw);
  const result =
    opts.scope === "per_account" ? scorePerAccount(posts) : score(posts);
  result.summary.duplicates_removed = duplicates;
  if (skipped > 0) result.summary.warnings.push(`Skipped ${skipped} malformed posts.`);
  if (duplicates > 0)
    result.summary.warnings.push(`Removed ${duplicates} duplicate posts by id.`);
  return { result, skipped, duplicates };
}
