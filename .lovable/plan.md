
# Twitter/X Analytics Dashboard — Plan

A single-page web app where you drag-and-drop a Twitter/X JSON export and immediately get scored posts, rankings, filters, and pattern analysis. All computation happens in the browser — no backend, no upload, your data never leaves the page.

The Python brief is ported to TypeScript so the same scoring model (weighted engagement, percentile scores, quality/overall/idea/virality/conversation/amplification, bookmark-reliability switch, statistical-reliability filter, post classification) runs live as you change filters.

## Pages / Structure

Single route `/` with these sections, switched via tabs:

1. **Upload & Overview** — drop zone + summary cards (total posts, total/median views, median engagement rate, bookmark coverage + warning, top post by overall/quality, top underexposed gem, date range).
2. **Rankings** — tabbed tables: Best Overall · Highest Quality · Best Ideas · Most Viral · Most Discussed · Most Saved · Underexposed Gems. Each row: score, text (truncated, expandable), date, views, likes, replies, retweets, quotes, bookmarks, labels, link to X.
3. **Explorer** — full sortable/filterable table over all posts (every score column available; column visibility toggle).
4. **Patterns** — aggregated cards/charts by has_media, is_quote_status, language, text-length bucket, word-count bucket, month/week/day-of-week. Each shows post_count, median views, median engagement rate, median quality, median virality.

Global filter bar (applies to Rankings, Explorer, Patterns):
- Date range
- Language
- Has media / text only / both
- Quote post / original / both
- Minimum views (slider, default = statistical-reliability threshold)
- Post label multi-select
- "Statistically reliable only" toggle (on by default)

Export buttons: download `posts_scored.csv/json`, `summary.json`, and each `top_*.csv` exactly as specified in the brief.

## Scoring (faithful port of the brief)

A pure TS module computes, for the uploaded dataset:
- Normalized fields (id, text, url, lang, views, likes, replies, retweets, quotes, bookmarks, has_media, media_count, is_quote_status, text_length with t.co stripping, word_count, created_date).
- Raw rates + weighted engagement (1/3/4/5/6).
- `reach_score = percentile(log1p(views))`.
- Percentile-rank scores for every rate metric.
- `bookmark_coverage` → toggles bookmark-reliable vs unreliable weight sets for `quality_score`, `overall_score`, `idea_quality_score`.
- `virality_score`, `conversation_score`, `amplification_score`.
- `is_statistically_reliable = views >= max(10000, median_views * 0.25)`.
- Classification → `post_labels[]` + `primary_post_type` with the priority Underexposed Gem > Utility > High-Quality > Viral > Conversation Bomb > Regular.
- Warnings (incomplete bookmarks, missing views).

Bayesian smoothing is left as a flag (off by default) so the default output matches the brief's plain formulas; can be enabled later.

LLM content labeling (topic/hook_type/etc.) is out of scope for v1 — the brief marks it optional and it requires a separate AI call per post.

## Design direction

Editorial analytics feel: dark slate background, single saturated accent (cyan), tabular Mono for numbers, generous whitespace, small Recharts visualisations (bar for distributions, line for time, scatter for views × engagement_rate with post-type color). Tokens added to `src/styles.css` (oklch). No purple gradients, no generic shadcn-looking dashboard.

## Tech notes

- Stack: existing TanStack Start project. Pure client-side — no server functions, no DB.
- Upload via `<input type=file>` + drag/drop; parsed with `JSON.parse` in a try/catch with a clean error state. Large file (your sample is ~216k lines / ~1k posts) easily fits in memory.
- State: a small Zustand store (or React context) holding `rawPosts`, `scoredPosts`, `summary`, `filters`.
- Tables: TanStack Table (already in the ecosystem) for sort/filter/pagination.
- Charts: Recharts.
- CSV export: tiny in-house serializer (no dep needed).
- File-based routes: `src/routes/index.tsx` becomes the dashboard; scoring lives in `src/lib/twitter-analytics/` (`normalize.ts`, `scores.ts`, `classify.ts`, `summary.ts`, `export.ts`) with unit-testable pure functions.

## What you'll be able to answer (matches brief's "Final Product Definition")

Which posts got the most reach · performed best relative to reach · were most saved · most shared · created the most discussion · which low-reach posts deserve repackaging · which formats/lengths/days perform best.

## Out of scope for v1 (easy follow-ups)

- LLM content labeling (topic/hook/emotion/reuse).
- Multi-account comparison / persistence across sessions.
- Bayesian-smoothed scoring as the default.
