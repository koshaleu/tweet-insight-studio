import type { PostLabel } from "./types";

interface ScoringInput {
  reach_score: number;
  amplification_score: number;
  conversation_score: number;
  quality_score: number;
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
): { primary_post_type: PostLabel; post_labels: PostLabel[] } {
  const labels: PostLabel[] = [];

  if (p.reach_score >= 80 && p.amplification_score >= 70) labels.push("Viral Post");
  if (p.quality_score >= 80 && p.is_statistically_reliable) labels.push("High-Quality Post");
  if (p.conversation_score >= 85 && p.amplification_score < 70)
    labels.push("Conversation Bomb");
  if (p.quality_score >= 80 && p.reach_score <= 50 && p.is_statistically_reliable)
    labels.push("Underexposed Gem");
  if (bookmark_reliable && p.bookmark_rate_score >= 85 && p.quality_score >= 70)
    labels.push("Utility Post");

  if (labels.length === 0) labels.push("Regular Post");

  let primary: PostLabel = "Regular Post";
  for (const l of PRIORITY) {
    if (labels.includes(l)) {
      primary = l;
      break;
    }
  }
  return { primary_post_type: primary, post_labels: labels };
}
