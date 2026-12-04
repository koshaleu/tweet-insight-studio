export function fmtInt(n: number): string {
  if (!Number.isFinite(n)) return "0";
  return new Intl.NumberFormat("en-US").format(Math.round(n));
}

export function fmtCompact(n: number): string {
  if (!Number.isFinite(n)) return "0";
  return new Intl.NumberFormat("en-US", { notation: "compact", maximumFractionDigits: 1 }).format(
    n,
  );
}

export function fmtPct(n: number, digits = 2): string {
  if (!Number.isFinite(n)) return "0%";
  return `${(n * 100).toFixed(digits)}%`;
}

export function fmtScore(n: number): string {
  if (!Number.isFinite(n)) return "0";
  return n.toFixed(1);
}

export function fmtDate(s: string | null | undefined): string {
  if (!s) return "—";
  return s;
}

export function truncate(s: string, n = 140): string {
  if (s.length <= n) return s;
  return s.slice(0, n - 1).trimEnd() + "…";
}

export const SCORE_TOOLTIPS: Record<string, string> = {
  overall_score:
    "Overall = balanced score using quality, virality, idea value, amplification and conversation.",
  quality_score:
    "Quality = how strongly the post worked relative to views (weighted ER + percentile rates).",
  virality_score: "Virality = reach plus redistribution signals.",
  idea_quality_score: "Idea = reusable idea signal based on saves, retweets, quotes and likes.",
  conversation_score: "Conversation = replies and quotes relative to views.",
  amplification_score: "Amplification = retweets and quotes relative to views.",
  weighted_engagement_rate:
    "Weighted ER gives more weight to high-intent actions: likes×1, replies×3, retweets×4, quotes×5, bookmarks×6.",
  engagement_rate: "Engagement Rate = (likes + replies + retweets + quotes + bookmarks) / views.",
  reach_score: "Reach = percentile of log(views).",
};
