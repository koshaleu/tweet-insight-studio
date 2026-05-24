import type { ScoredPost } from "./types";

const POSTS_COLUMNS: (keyof ScoredPost)[] = [
  "id",
  "url",
  "account_handle",
  "account_name",
  "created_at",
  "created_date",
  "text",
  "lang",
  "views",
  "likes",
  "replies",
  "retweets",
  "quotes",
  "bookmarks",
  "has_bookmark_data",
  "has_media",
  "is_quote_status",
  "text_length",
  "word_count",
  "total_engagement",
  "weighted_engagement",
  "engagement_rate",
  "weighted_engagement_rate",
  "like_rate",
  "reply_rate",
  "retweet_rate",
  "quote_rate",
  "bookmark_rate",
  "amplification_rate",
  "conversation_rate",
  "reach_score",
  "quality_score",
  "overall_score",
  "idea_quality_score",
  "virality_score",
  "conversation_score",
  "amplification_score",
  "is_statistically_reliable",
  "primary_post_type",
  "post_labels",
  "label_reason",
  "reuse_recommendation",
  "hookType",
  "contentJob",
  "formatType",
];

function csvCell(v: unknown): string {
  if (v === null || v === undefined) return "";
  if (Array.isArray(v)) return csvCell(v.join("|"));
  const s = typeof v === "number" ? (Number.isInteger(v) ? String(v) : v.toFixed(6)) : String(v);
  if (/[",\n\r]/.test(s)) return `"${s.replace(/"/g, '""')}"`;
  return s;
}

export function toCSV<T>(rows: T[], columns: (keyof T)[]): string {
  const header = columns.map((c) => String(c)).join(",");
  const body = rows
    .map((r) => columns.map((c) => csvCell((r as Record<string, unknown>)[c as string])).join(","))
    .join("\n");
  return `${header}\n${body}`;
}

export function postsToCSV(posts: ScoredPost[]): string {
  // include score breakdown as JSON column
  const enriched = posts.map((p) => ({
    ...p,
    scoreBreakdownJson: JSON.stringify(p.breakdowns),
  }));
  return toCSV(enriched as unknown as ScoredPost[], [
    ...POSTS_COLUMNS,
    "scoreBreakdownJson" as keyof ScoredPost,
  ]);
}

export function download(filename: string, content: string, mime = "text/csv;charset=utf-8") {
  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
