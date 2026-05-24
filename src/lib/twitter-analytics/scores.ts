import { classify } from "./classify";
import type {
  AnalyticsResult,
  AnalyticsSummary,
  NormalizedPost,
  ScoredPost,
} from "./types";

function median(nums: number[]): number {
  if (nums.length === 0) return 0;
  const s = [...nums].sort((a, b) => a - b);
  const m = Math.floor(s.length / 2);
  return s.length % 2 === 0 ? (s[m - 1] + s[m]) / 2 : s[m];
}

/** Percentile rank 0-100. Average rank for ties. */
function percentileRanks(values: number[]): number[] {
  const n = values.length;
  if (n === 0) return [];
  const indexed = values.map((v, i) => ({ v, i }));
  indexed.sort((a, b) => a.v - b.v);
  const ranks = new Array<number>(n);
  let i = 0;
  while (i < n) {
    let j = i;
    while (j + 1 < n && indexed[j + 1].v === indexed[i].v) j++;
    // average rank (1-based) for tied group [i..j]
    const avgRank = (i + j) / 2 + 1;
    const pct = n === 1 ? 100 : ((avgRank - 1) / (n - 1)) * 100;
    for (let k = i; k <= j; k++) ranks[indexed[k].i] = pct;
    i = j + 1;
  }
  return ranks;
}

function safeRate(num: number, views: number): number {
  return views > 0 ? num / views : 0;
}

export function score(posts: NormalizedPost[]): AnalyticsResult {
  const n = posts.length;

  // basic rates
  const base = posts.map((p) => {
    const total_engagement = p.likes + p.replies + p.retweets + p.quotes + p.bookmarks;
    const weighted_engagement =
      p.likes * 1 + p.replies * 3 + p.retweets * 4 + p.quotes * 5 + p.bookmarks * 6;
    return {
      ...p,
      total_engagement,
      weighted_engagement,
      engagement_rate: safeRate(total_engagement, p.views),
      weighted_engagement_rate: safeRate(weighted_engagement, p.views),
      like_rate: safeRate(p.likes, p.views),
      reply_rate: safeRate(p.replies, p.views),
      retweet_rate: safeRate(p.retweets, p.views),
      quote_rate: safeRate(p.quotes, p.views),
      bookmark_rate: safeRate(p.bookmarks, p.views),
      amplification_rate: safeRate(p.retweets + p.quotes, p.views),
      conversation_rate: safeRate(p.replies + p.quotes, p.views),
    };
  });

  const viewsArr = base.map((b) => b.views);
  const med_views = median(viewsArr);
  const minViewsThreshold = Math.max(10000, med_views * 0.25);

  // bookmark reliability
  const withBookmarks = base.filter((b) => b.bookmarks > 0).length;
  const bookmark_coverage = n > 0 ? withBookmarks / n : 0;
  const bookmark_reliable = bookmark_coverage >= 0.5;

  // missing views warning
  const missingViews = base.filter((b) => b.views <= 0).length;

  // percentile inputs
  const reach_raw = base.map((b) => Math.log1p(Math.max(0, b.views)));
  const reach_score = percentileRanks(reach_raw);
  const like_rate_score = percentileRanks(base.map((b) => b.like_rate));
  const reply_rate_score = percentileRanks(base.map((b) => b.reply_rate));
  const retweet_rate_score = percentileRanks(base.map((b) => b.retweet_rate));
  const quote_rate_score = percentileRanks(base.map((b) => b.quote_rate));
  const bookmark_rate_score = percentileRanks(base.map((b) => b.bookmark_rate));
  const engagement_rate_score = percentileRanks(base.map((b) => b.engagement_rate));
  const weighted_engagement_rate_score = percentileRanks(
    base.map((b) => b.weighted_engagement_rate),
  );
  const amplification_score = percentileRanks(base.map((b) => b.amplification_rate));
  const conversation_score = percentileRanks(base.map((b) => b.conversation_rate));

  const scored: ScoredPost[] = base.map((b, i) => {
    const quality_score = bookmark_reliable
      ? 0.25 * like_rate_score[i] +
        0.2 * reply_rate_score[i] +
        0.2 * retweet_rate_score[i] +
        0.15 * quote_rate_score[i] +
        0.2 * bookmark_rate_score[i]
      : 0.3 * like_rate_score[i] +
        0.25 * reply_rate_score[i] +
        0.25 * retweet_rate_score[i] +
        0.2 * quote_rate_score[i];

    const overall_score = bookmark_reliable
      ? 0.35 * quality_score +
        0.25 * amplification_score[i] +
        0.2 * bookmark_rate_score[i] +
        0.1 * conversation_score[i] +
        0.1 * reach_score[i]
      : 0.45 * quality_score +
        0.25 * amplification_score[i] +
        0.15 * conversation_score[i] +
        0.15 * reach_score[i];

    const idea_quality_score = bookmark_reliable
      ? 0.4 * bookmark_rate_score[i] +
        0.3 * retweet_rate_score[i] +
        0.2 * like_rate_score[i] +
        0.1 * quote_rate_score[i]
      : 0.4 * retweet_rate_score[i] +
        0.3 * like_rate_score[i] +
        0.2 * quote_rate_score[i] +
        0.1 * reply_rate_score[i];

    const virality_score =
      0.35 * reach_score[i] +
      0.3 * retweet_rate_score[i] +
      0.2 * quote_rate_score[i] +
      0.15 * reply_rate_score[i];

    const is_statistically_reliable = b.views >= minViewsThreshold;

    const partial = {
      ...b,
      reach_score: reach_score[i],
      like_rate_score: like_rate_score[i],
      reply_rate_score: reply_rate_score[i],
      retweet_rate_score: retweet_rate_score[i],
      quote_rate_score: quote_rate_score[i],
      bookmark_rate_score: bookmark_rate_score[i],
      engagement_rate_score: engagement_rate_score[i],
      weighted_engagement_rate_score: weighted_engagement_rate_score[i],
      amplification_score: amplification_score[i],
      conversation_score: conversation_score[i],
      quality_score,
      overall_score,
      idea_quality_score,
      virality_score,
      is_statistically_reliable,
    };

    const { primary_post_type, post_labels } = classify(partial, bookmark_reliable);

    return { ...partial, primary_post_type, post_labels };
  });

  const warnings: string[] = [];
  if (!bookmark_reliable) {
    warnings.push(
      "bookmark_count appears incomplete. Bookmark-based scores may be unreliable.",
    );
  }
  if (n > 0 && missingViews / n > 0.1) {
    warnings.push(
      `views_count is missing or zero for ${missingViews} of ${n} posts. Reach and rate scores may be skewed.`,
    );
  }

  const dates = scored.map((s) => s.created_ts).filter((t) => t > 0).sort((a, b) => a - b);
  const summary: AnalyticsSummary = {
    total_posts: n,
    date_min: dates.length ? new Date(dates[0]).toISOString().slice(0, 10) : null,
    date_max: dates.length ? new Date(dates[dates.length - 1]).toISOString().slice(0, 10) : null,
    total_views: scored.reduce((s, p) => s + p.views, 0),
    total_likes: scored.reduce((s, p) => s + p.likes, 0),
    total_replies: scored.reduce((s, p) => s + p.replies, 0),
    total_retweets: scored.reduce((s, p) => s + p.retweets, 0),
    total_quotes: scored.reduce((s, p) => s + p.quotes, 0),
    total_bookmarks: scored.reduce((s, p) => s + p.bookmarks, 0),
    median_views: med_views,
    median_engagement_rate: median(scored.map((p) => p.engagement_rate)),
    median_weighted_engagement_rate: median(scored.map((p) => p.weighted_engagement_rate)),
    bookmark_coverage,
    bookmark_reliable,
    warnings,
  };

  return { posts: scored, summary };
}
