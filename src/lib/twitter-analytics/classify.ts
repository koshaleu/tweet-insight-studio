import type { PostLabel } from "./types";

interface ScoringInput {
  views: number;
  median_views: number;
  reach_score: number;
  virality_score: number;
  amplification_score: number;
  conversation_score: number;
  conversation_rate_score: number;
  quality_score: number;
  idea_quality_score: number;
  bookmark_rate_score: number;
  is_statistically_reliable: boolean;
}

const PRIORITY: PostLabel[] = [
  "Underexposed Gem",
  "Utility Post",
  "High-Quality Post",
  "Viral Post",
  "Conversation Bomb",
  "Regular Post",
];

export function classify(
  p: ScoringInput,
  bookmark_reliable: boolean,
): { primary: PostLabel; labels: PostLabel[]; reason: string } {
  const labels: PostLabel[] = [];
  const reasons: string[] = [];

  if (p.virality_score >= 85) {
    labels.push("Viral Post");
    reasons.push(`virality ${p.virality_score.toFixed(1)} ≥ 85`);
  }
  if (p.quality_score >= 85) {
    labels.push("High-Quality Post");
    reasons.push(`quality ${p.quality_score.toFixed(1)} ≥ 85`);
  }
  if (p.conversation_score >= 85 && p.conversation_rate_score >= 85) {
    labels.push("Conversation Bomb");
    reasons.push(
      `convo ${p.conversation_score.toFixed(1)} & rate p${p.conversation_rate_score.toFixed(0)} ≥ 85`,
    );
  }
  if (p.quality_score >= 85 && p.views <= p.median_views && p.is_statistically_reliable) {
    labels.push("Underexposed Gem");
    reasons.push(`quality ≥ 85 but views ≤ median (${p.views} ≤ ${Math.round(p.median_views)})`);
  }
  if (bookmark_reliable) {
    if (p.idea_quality_score >= 85 && p.bookmark_rate_score >= 80) {
      labels.push("Utility Post");
      reasons.push(
        `idea ${p.idea_quality_score.toFixed(1)} & bookmark p${p.bookmark_rate_score.toFixed(0)}`,
      );
    }
  } else {
    if (p.idea_quality_score >= 85 && p.amplification_score >= 80) {
      labels.push("Utility Post");
      reasons.push(
        `idea ${p.idea_quality_score.toFixed(1)} & amp ${p.amplification_score.toFixed(1)} (bookmark data partial)`,
      );
    }
  }

  if (labels.length === 0) labels.push("Regular Post");

  let primary: PostLabel = "Regular Post";
  for (const l of PRIORITY) {
    if (labels.includes(l)) {
      primary = l;
      break;
    }
  }
  return { primary, labels, reason: reasons.join("; ") };
}
