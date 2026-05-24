## Plan: Improve Twitter/X Analytics Dashboard

Refactor the scoring engine and UI according to the instructions in `codex_twitter_analytics_improvements.md`. Implementation follows the file's priority order (sections 1–18), grouped into 6 phases.

### Phase 1 — Scoring engine rewrite (`src/lib/twitter-analytics/`)

**`normalize.ts`**
- Add `hasBookmarkData` (`bookmark_count` is numeric).
- Detect `accountHandle` / `accountName` from `user.core.screen_name` etc.
- Dedupe by `id_str`. Support arrays from multiple files.

**`scores.ts` — rewrite**
- Compute base rates: like/reply/retweet/quote/bookmark/engagement/weighted-engagement/conversation/amplification.
- **Weighted ER (WER)** with weights 1/3/4/5/6 (likes/replies/retweets/quotes/bookmarks).
- **Bookmark reliability**: `bookmarkCoverage = withData/total`, `nonZeroCoverage = >0/total`. `bookmarksReliable = coverage≥0.5 && nonZero≥0.3`.
- **Bayesian-adjusted rates**: `adjusted = (actions + medianRate * priorViews) / (views + priorViews)` with `priorViews = medianViews * 0.25`. Use adjusted rates for percentile scoring; keep raw rates for display.
- Percentile scores for every adjusted rate + `reachP = percentile(log1p(views))`.
- New score formulas with bookmark-reliable / unreliable branches:
  - Quality, Idea, Virality, Conversation, Amplification, Overall — per spec §12.
- Persist a `ScoreBreakdown` per score per post: `{ name, finalScore, components: [{ name, rawValue, percentile, weight, enabled, note? }] }`.

**`classify.ts` — updated labels** per §13:
- VIRAL: virality≥85
- HIGH-QUALITY: quality≥85
- CONVERSATION BOMB: convo≥85 AND convoRateP≥85
- UNDEREXPOSED GEM: quality≥85 AND views≤medianViews AND reliable
- UTILITY: reliable→idea≥85 & bookmarkRateP≥80; unreliable→idea≥85 & amp≥80 (with note)

**`reuse.ts` (new)** — rule-based reuse recommendation per §7.

**`classify-content.ts` (new)** — heuristic hookType/contentJob/formatType per §10.

**`types.ts`** — extend `ScoredPost` with: `weightedEngagement`, `weightedEngagementRate`, all adjusted rates, all percentile scores, `breakdowns`, `reuseRecommendation`, `hookType`, `contentJob`, `formatType`, `accountHandle`, `accountName`, `hasBookmarkData`. Add `AnalyticsResult.bookmarkReliability: { coverage, nonZeroCoverage, reliable }` and `medianViews`, account list, distribution stats.

**`export.ts`** — extend CSV columns per §14 (incl. `reuseRecommendation`, classifications, `scoreBreakdownJson`).

### Phase 2 — Multi-account & scoping
- `UploadZone`: accept multiple JSON files, merge & dedupe.
- Account filter in `FilterBar` (`All / @handle1 / @handle2`).
- "Scoring scope" toggle: `Global | Per Account` (default Per Account). When per-account, run `score()` per account group then merge.

### Phase 3 — Rankings UI
- `RankingTable`: add `Rank by: [Rate] [Volume] [Balanced]` toggle on Most Viral / Most Discussed / Most Saved / Best Ideas. Default Balanced.
- Rename "Most Saved" → "Most Saved (partial data)" with subtitle when unreliable.
- Add new column `Reuse` to rankings + explorer.
- Add `WER` column.

### Phase 4 — Score breakdown UI
- New `ScoreCell.tsx`: tooltip with short definition, click opens `ScoreBreakdownDialog` listing components (rawValue, percentile, weight, enabled, note).
- Label badges get tooltips explaining why label applied (using breakdown values).

### Phase 5 — Overview, Patterns, Diagnostics
- **Overview**: add cards "Most Viral by Reach", "Most Efficient Post" (highest adjusted WER), "Most Saved Post", "Most Discussed Post". Show bookmark coverage % dynamically. Add short explanatory copy near tabs.
- **Patterns**:
  - Metric selector: Median Views / ER / WER / Quality / Idea / Amp / Convo (default Median Quality).
  - Show `n=` on each bar; low-confidence styling for `n<5` with tooltip.
  - Custom tooltip with `n, median, p75, mean, max`.
  - De-emphasize language chart (move down, add zxx explanation).
  - Add charts for hookType / formatType / contentJob (heuristic).
- **Diagnostics tab (new)**: data quality, formula reference, bookmark reliability narrative, score correlation table (Pearson), distribution percentiles (p10/25/50/75/90/95/99) per metric.

### Phase 6 — Copy & footer
- Add explanatory paragraph under header.
- Append "Scores are relative to the currently loaded dataset and filters." to footer.

### Out of scope (kept simple for v1)
- Manual editing of heuristic content tags (read-only heuristics only).
- AI-driven classification.

### File map
- Modify: `normalize.ts`, `scores.ts`, `classify.ts`, `types.ts`, `export.ts`, `index.ts`, `use-filters.ts`, `UploadZone.tsx`, `FilterBar.tsx`, `OverviewView.tsx`, `RankingTable.tsx`, `PostExplorer.tsx`, `PatternsView.tsx`, `LabelBadge.tsx`, `format.ts`, `routes/index.tsx`.
- New: `reuse.ts`, `classify-content.ts`, `dashboard/ScoreCell.tsx`, `dashboard/ScoreBreakdownDialog.tsx`, `dashboard/DiagnosticsView.tsx`, `dashboard/ReuseBadge.tsx`.

### Verification
- Manual smoke against uploaded JSON: confirm WER appears, bookmark warning propagates, Reuse populated, Diagnostics renders, multi-account filter works after uploading 2 files.
