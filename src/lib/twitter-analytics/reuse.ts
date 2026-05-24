import type { ScoredPost } from "./types";

export function reuseRecommendation(
  p: Pick<
    ScoredPost,
    | "idea_quality_score"
    | "bookmark_rate_score"
    | "amplification_score"
    | "virality_score"
    | "conversation_score"
    | "quality_score"
    | "reach_score"
    | "views"
  >,
  ctx: { bookmarksReliable: boolean; medianViews: number },
): string {
  const bookmarkHigh = p.bookmark_rate_score >= 80;

  if (p.idea_quality_score >= 85 && ctx.bookmarksReliable && bookmarkHigh)
    return "Newsletter / LinkedIn / Carousel";
  if (p.idea_quality_score >= 85 && !ctx.bookmarksReliable && p.amplification_score >= 80)
    return "LinkedIn / Thread / Carousel";
  if (p.virality_score >= 85 && p.amplification_score >= 80)
    return "Short post / Hook pattern";
  if (p.conversation_score >= 85 && p.amplification_score < 70)
    return "Debate post / Use carefully";
  if (p.quality_score >= 85 && p.views < ctx.medianViews)
    return "Repost / Expand";
  if (p.reach_score >= 85 && p.quality_score < 60)
    return "Observe only / Do not copy blindly";
  return "Reference only";
}
