import { classify } from "./classify";
import { reuseRecommendation } from "./reuse";
import type {
  AnalyticsResult,
  AnalyticsSummary,
  ContentClassification,
  DistributionStats,
  NormalizedPost,
  ScoreBreakdown,
  ScoreComponent,
  ScoredPost,
} from "./types";

function median(nums: number[]): number {
  if (nums.length === 0) return 0;
  const s = [...nums].sort((a, b) => a - b);
  const m = Math.floor(s.length / 2);
  return s.length % 2 === 0 ? (s[m - 1] + s[m]) / 2 : s[m];
}

function quantile(sorted: number[], q: number): number {
  if (sorted.length === 0) return 0;
  const pos = (sorted.length - 1) * q;
  const lo = Math.floor(pos);
  const hi = Math.ceil(pos);
  if (lo === hi) return sorted[lo];
  return sorted[lo] + (sorted[hi] - sorted[lo]) * (pos - lo);
}

function distribution(values: number[]): DistributionStats {
  const s = [...values].sort((a, b) => a - b);
  return {
    p10: quantile(s, 0.1),
    p25: quantile(s, 0.25),
    p50: quantile(s, 0.5),
    p75: quantile(s, 0.75),
    p90: quantile(s, 0.9),
    p95: quantile(s, 0.95),
    p99: quantile(s, 0.99),
  };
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

function weighted(
  parts: {
    name: string;
    value: number;
    weight: number;
    raw?: number;
    enabled?: boolean;
    note?: string;
  }[],
): {
  score: number;
  components: ScoreComponent[];
} {
  const enabled = parts.filter((p) => p.enabled !== false);
  const totalWeight = enabled.reduce((s, p) => s + p.weight, 0) || 1;
  const score = enabled.reduce((s, p) => s + (p.value * p.weight) / totalWeight, 0);
  const components: ScoreComponent[] = parts.map((p) => ({
    name: p.name,
    rawValue: p.raw ?? p.value,
    percentile: p.value,
    weight: p.weight,
    enabled: p.enabled !== false,
    note: p.note,
  }));
  return { score, components };
}

export function score(posts: (NormalizedPost & ContentClassification)[]): AnalyticsResult {
  const n = posts.length;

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
  const withBookmarkData = base.filter((b) => b.has_bookmark_data).length;
  const withBookmarksGtZero = base.filter((b) => b.bookmarks > 0).length;
  const bookmark_coverage = n > 0 ? withBookmarkData / n : 0;
  const bookmark_nonzero_coverage = n > 0 ? withBookmarksGtZero / n : 0;
  const bookmark_reliable = bookmark_coverage >= 0.5 && bookmark_nonzero_coverage >= 0.3;

  // Bayesian smoothing prior — use median views * 0.25, fallback 1000
  const priorViews = Math.max(1000, med_views * 0.25);
  const globalRate = (field: keyof (typeof base)[number]) => {
    const total = base.reduce((s, b) => s + (b[field] as number), 0);
    const totalViews = base.reduce((s, b) => s + b.views, 0);
    return totalViews > 0 ? total / totalViews : 0;
  };
  const gLike = globalRate("likes");
  const gReply = globalRate("replies");
  const gRetweet = globalRate("retweets");
  const gQuote = globalRate("quotes");
  const gBookmark = globalRate("bookmarks");
  const gEng = gLike + gReply + gRetweet + gQuote + gBookmark;
  const gWeighted = gLike * 1 + gReply * 3 + gRetweet * 4 + gQuote * 5 + gBookmark * 6;
  const gConvo = gReply + gQuote;
  const gAmp = gRetweet + gQuote;

  const adjust = (actions: number, views: number, gRate: number): number =>
    (actions + gRate * priorViews) / (views + priorViews);

  const adj = base.map((b) => ({
    adj_like_rate: adjust(b.likes, b.views, gLike),
    adj_reply_rate: adjust(b.replies, b.views, gReply),
    adj_retweet_rate: adjust(b.retweets, b.views, gRetweet),
    adj_quote_rate: adjust(b.quotes, b.views, gQuote),
    adj_bookmark_rate: adjust(b.bookmarks, b.views, gBookmark),
    adj_engagement_rate: adjust(b.total_engagement, b.views, gEng),
    adj_weighted_engagement_rate: adjust(b.weighted_engagement, b.views, gWeighted),
    adj_conversation_rate: adjust(b.replies + b.quotes, b.views, gConvo),
    adj_amplification_rate: adjust(b.retweets + b.quotes, b.views, gAmp),
  }));

  const reach_raw = base.map((b) => Math.log1p(Math.max(0, b.views)));
  const reach_score = percentileRanks(reach_raw);
  const like_rate_score = percentileRanks(adj.map((a) => a.adj_like_rate));
  const reply_rate_score = percentileRanks(adj.map((a) => a.adj_reply_rate));
  const retweet_rate_score = percentileRanks(adj.map((a) => a.adj_retweet_rate));
  const quote_rate_score = percentileRanks(adj.map((a) => a.adj_quote_rate));
  const bookmark_rate_score = percentileRanks(adj.map((a) => a.adj_bookmark_rate));
  const engagement_rate_score = percentileRanks(adj.map((a) => a.adj_engagement_rate));
  const weighted_engagement_rate_score = percentileRanks(
    adj.map((a) => a.adj_weighted_engagement_rate),
  );
  const conversation_rate_score = percentileRanks(adj.map((a) => a.adj_conversation_rate));
  const amplification_rate_score = percentileRanks(adj.map((a) => a.adj_amplification_rate));

  const scored: ScoredPost[] = base.map((b, i) => {
    // Quality
    const qualityParts = bookmark_reliable
      ? [
          {
            name: "Weighted ER",
            value: weighted_engagement_rate_score[i],
            weight: 25,
            raw: b.weighted_engagement_rate,
          },
          { name: "Like rate", value: like_rate_score[i], weight: 20, raw: b.like_rate },
          { name: "Retweet rate", value: retweet_rate_score[i], weight: 20, raw: b.retweet_rate },
          { name: "Reply rate", value: reply_rate_score[i], weight: 15, raw: b.reply_rate },
          { name: "Quote rate", value: quote_rate_score[i], weight: 10, raw: b.quote_rate },
          {
            name: "Bookmark rate",
            value: bookmark_rate_score[i],
            weight: 10,
            raw: b.bookmark_rate,
          },
        ]
      : [
          {
            name: "Weighted ER",
            value: weighted_engagement_rate_score[i],
            weight: 30,
            raw: b.weighted_engagement_rate,
          },
          { name: "Like rate", value: like_rate_score[i], weight: 25, raw: b.like_rate },
          { name: "Retweet rate", value: retweet_rate_score[i], weight: 25, raw: b.retweet_rate },
          { name: "Reply rate", value: reply_rate_score[i], weight: 10, raw: b.reply_rate },
          { name: "Quote rate", value: quote_rate_score[i], weight: 10, raw: b.quote_rate },
          {
            name: "Bookmark rate",
            value: bookmark_rate_score[i],
            weight: 0,
            raw: b.bookmark_rate,
            enabled: false,
            note: "partial bookmark data",
          },
        ];
    const quality = weighted(qualityParts);

    // Idea
    const ideaParts = bookmark_reliable
      ? [
          {
            name: "Bookmark rate",
            value: bookmark_rate_score[i],
            weight: 40,
            raw: b.bookmark_rate,
          },
          { name: "Retweet rate", value: retweet_rate_score[i], weight: 30, raw: b.retweet_rate },
          { name: "Like rate", value: like_rate_score[i], weight: 20, raw: b.like_rate },
          { name: "Quote rate", value: quote_rate_score[i], weight: 10, raw: b.quote_rate },
        ]
      : [
          { name: "Retweet rate", value: retweet_rate_score[i], weight: 40, raw: b.retweet_rate },
          { name: "Quote rate", value: quote_rate_score[i], weight: 25, raw: b.quote_rate },
          { name: "Like rate", value: like_rate_score[i], weight: 25, raw: b.like_rate },
          { name: "Reply rate", value: reply_rate_score[i], weight: 10, raw: b.reply_rate },
          {
            name: "Bookmark rate",
            value: bookmark_rate_score[i],
            weight: 0,
            raw: b.bookmark_rate,
            enabled: false,
            note: "partial bookmark data",
          },
        ];
    const idea = weighted(ideaParts);

    // Virality
    const virality = weighted([
      { name: "Reach", value: reach_score[i], weight: 40, raw: b.views },
      {
        name: "Amplification rate",
        value: amplification_rate_score[i],
        weight: 30,
        raw: b.amplification_rate,
      },
      { name: "Retweet rate", value: retweet_rate_score[i], weight: 20, raw: b.retweet_rate },
      { name: "Quote rate", value: quote_rate_score[i], weight: 10, raw: b.quote_rate },
    ]);

    // Conversation
    const convo = weighted([
      {
        name: "Conversation rate",
        value: conversation_rate_score[i],
        weight: 70,
        raw: b.conversation_rate,
      },
      { name: "Reply rate", value: reply_rate_score[i], weight: 20, raw: b.reply_rate },
      { name: "Quote rate", value: quote_rate_score[i], weight: 10, raw: b.quote_rate },
    ]);

    // Amplification
    const amp = weighted([
      {
        name: "Amplification rate",
        value: amplification_rate_score[i],
        weight: 60,
        raw: b.amplification_rate,
      },
      { name: "Retweet rate", value: retweet_rate_score[i], weight: 25, raw: b.retweet_rate },
      { name: "Quote rate", value: quote_rate_score[i], weight: 15, raw: b.quote_rate },
    ]);

    // Overall
    const overallParts = bookmark_reliable
      ? [
          { name: "Quality", value: quality.score, weight: 35 },
          { name: "Virality", value: virality.score, weight: 20 },
          { name: "Idea", value: idea.score, weight: 20 },
          { name: "Amplification", value: amp.score, weight: 15 },
          { name: "Conversation", value: convo.score, weight: 10 },
        ]
      : [
          { name: "Quality", value: quality.score, weight: 40 },
          { name: "Virality", value: virality.score, weight: 25 },
          { name: "Idea", value: idea.score, weight: 15 },
          { name: "Amplification", value: amp.score, weight: 15 },
          { name: "Conversation", value: convo.score, weight: 5 },
        ];
    const overall = weighted(overallParts);

    const is_statistically_reliable = b.views >= minViewsThreshold;

    const cls = classify(
      {
        views: b.views,
        median_views: med_views,
        reach_score: reach_score[i],
        virality_score: virality.score,
        amplification_score: amp.score,
        conversation_score: convo.score,
        conversation_rate_score: conversation_rate_score[i],
        quality_score: quality.score,
        idea_quality_score: idea.score,
        bookmark_rate_score: bookmark_rate_score[i],
        is_statistically_reliable,
      },
      bookmark_reliable,
    );

    const breakdowns: Record<string, ScoreBreakdown> = {
      overall_score: {
        scoreName: "Overall",
        finalScore: overall.score,
        components: overall.components,
      },
      quality_score: {
        scoreName: "Quality",
        finalScore: quality.score,
        components: quality.components,
      },
      idea_quality_score: {
        scoreName: "Idea",
        finalScore: idea.score,
        components: idea.components,
      },
      virality_score: {
        scoreName: "Virality",
        finalScore: virality.score,
        components: virality.components,
      },
      conversation_score: {
        scoreName: "Conversation",
        finalScore: convo.score,
        components: convo.components,
      },
      amplification_score: {
        scoreName: "Amplification",
        finalScore: amp.score,
        components: amp.components,
      },
    };

    const reuse = reuseRecommendation(
      {
        idea_quality_score: idea.score,
        bookmark_rate_score: bookmark_rate_score[i],
        amplification_score: amp.score,
        virality_score: virality.score,
        conversation_score: convo.score,
        quality_score: quality.score,
        reach_score: reach_score[i],
        views: b.views,
      },
      { bookmarksReliable: bookmark_reliable, medianViews: med_views },
    );

    return {
      ...b,
      ...adj[i],
      reach_score: reach_score[i],
      like_rate_score: like_rate_score[i],
      reply_rate_score: reply_rate_score[i],
      retweet_rate_score: retweet_rate_score[i],
      quote_rate_score: quote_rate_score[i],
      bookmark_rate_score: bookmark_rate_score[i],
      engagement_rate_score: engagement_rate_score[i],
      weighted_engagement_rate_score: weighted_engagement_rate_score[i],
      conversation_rate_score: conversation_rate_score[i],
      amplification_rate_score: amplification_rate_score[i],
      amplification_score: amp.score,
      conversation_score: convo.score,
      quality_score: quality.score,
      overall_score: overall.score,
      idea_quality_score: idea.score,
      virality_score: virality.score,
      is_statistically_reliable,
      primary_post_type: cls.primary,
      post_labels: cls.labels,
      label_reason: cls.reason,
      reuse_recommendation: reuse,
      breakdowns,
    };
  });

  const warnings: string[] = [];
  if (!bookmark_reliable) {
    const pct = Math.round(bookmark_coverage * 100);
    warnings.push(
      `Bookmark data is partial (coverage ${pct}%). Bookmark weight was discounted and redistributed across retweets, quotes, replies, and likes.`,
    );
  }
  const missingViews = base.filter((b) => b.views <= 0).length;
  if (n > 0 && missingViews / n > 0.1) {
    warnings.push(
      `views_count is missing or zero for ${missingViews} of ${n} posts. Reach and rate scores may be skewed.`,
    );
  }

  const dates = scored
    .map((s) => s.created_ts)
    .filter((t) => t > 0)
    .sort((a, b) => a - b);

  // accounts
  const accMap = new Map<string, { handle: string; name: string; count: number }>();
  for (const p of scored) {
    if (!p.account_handle) continue;
    const k = p.account_handle;
    const cur = accMap.get(k) ?? { handle: p.account_handle, name: p.account_name, count: 0 };
    cur.count += 1;
    if (!cur.name && p.account_name) cur.name = p.account_name;
    accMap.set(k, cur);
  }

  const langMap = new Map<string, number>();
  for (const p of scored) langMap.set(p.lang, (langMap.get(p.lang) ?? 0) + 1);

  const distributions: Record<string, DistributionStats> = {
    views: distribution(scored.map((p) => p.views)),
    engagement_rate: distribution(scored.map((p) => p.engagement_rate)),
    weighted_engagement_rate: distribution(scored.map((p) => p.weighted_engagement_rate)),
    likes: distribution(scored.map((p) => p.likes)),
    replies: distribution(scored.map((p) => p.replies)),
    retweets: distribution(scored.map((p) => p.retweets)),
    quotes: distribution(scored.map((p) => p.quotes)),
    bookmarks: distribution(scored.map((p) => p.bookmarks)),
  };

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
    bookmark_nonzero_coverage,
    bookmark_reliable,
    posts_with_valid_views: scored.filter((p) => p.views > 0).length,
    posts_with_valid_dates: scored.filter((p) => p.created_ts > 0).length,
    posts_with_bookmark_data: withBookmarkData,
    posts_with_bookmark_gt_zero: withBookmarksGtZero,
    duplicates_removed: 0,
    detected_accounts: Array.from(accMap.values()).sort((a, b) => b.count - a.count),
    languages: Array.from(langMap.entries())
      .map(([lang, count]) => ({ lang, count }))
      .sort((a, b) => b.count - a.count),
    distributions,
    warnings,
  };

  return { posts: scored, summary };
}

/** Run scoring per account, then merge into a single AnalyticsResult. */
export function scorePerAccount(
  posts: (NormalizedPost & ContentClassification)[],
): AnalyticsResult {
  const groups = new Map<string, (NormalizedPost & ContentClassification)[]>();
  for (const p of posts) {
    const k = p.account_handle || "__unknown__";
    if (!groups.has(k)) groups.set(k, []);
    groups.get(k)!.push(p);
  }
  if (groups.size <= 1) return score(posts);

  const merged: ScoredPost[] = [];
  const warnings = new Set<string>();
  for (const grp of groups.values()) {
    const r = score(grp);
    merged.push(...r.posts);
    for (const w of r.summary.warnings) warnings.add(w);
  }
  // recompute summary from merged across all posts (using global distributions)
  const overall = score(posts);
  // replace overall.posts with per-account-scored posts
  return {
    posts: merged,
    summary: { ...overall.summary, warnings: Array.from(warnings) },
  };
}
