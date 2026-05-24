## Goal

Add a top-level **Media** tab that surfaces posts containing media and helps spot which images / videos / GIFs are *associated with* stronger performance. Wording stays directional: "likely", "media-assisted", "media lift proxy" — never causal.

## Scope summary

- Additive UI tab. No changes to existing scoring math, classification, or other tabs' behavior.
- Small extension of `NormalizedPost` so media URLs flow into the UI.
- New proxy metric **Media Lift** computed on the client from existing scored fields (no new heavy math, no DB).

## 1. Media tab placement & filters

- New `Section` value `"media"`, nav button labeled **Media** with the `Images` lucide icon, placed between **Patterns** and **Diagnostics**.
- Reuses `FilterBar` exactly as the other tabs do (date, language, account, media, type, min views, reliable-only, labels).
- Working set: `filtered.filter(p => p.has_media && p.media.length > 0)`.
- Header line: `X media posts of Y total posts` (X = media-filtered count, Y = `result.posts.length`). Bookmark-coverage caveat shown inline when `!result.summary.bookmark_reliable`.

## 2. Media Lift proxy (no causality)

Computed for media posts only, on the fly, inside the Media tab:

- **Baseline**: median of a chosen score (default Quality) across the *currently filtered non-media posts*. If the filtered set has fewer than 20 non-media posts, fall back to dataset-wide non-media median and surface a small "directional only" note.
- **Lift value**: `mediaLift = post.score - baseline` (also exposed as `mediaLiftRatio = post.score / max(baseline, 1)`).
- Displayed as `+12 vs non-media median` (color-coded, neutral wording).
- Sort dimension `media_lift` added to the grid sorter.
- A short caption under the header explains: *"Media Lift compares this post's score to the median non-media post in the current filter. It is a proxy signal; it does not prove the media caused the result."*

## 3. Sortable media grid (`MediaGrid.tsx`, new)

- Sort dropdown / pill row, dimensions:
  - `media_lift` (default), `overall`, `quality`, `idea`, `viral`, `discussed`, `saved`, `reach`, `views`, `weighted_engagement_rate`, `created_ts`.
- Direction toggle (desc default).
- Layout: CSS grid `grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5`, square tiles via `aspect-square` + `object-cover`.
- Tile contents:
  - First media item as thumbnail (poster image for video/GIF).
  - Top-left chip: media type icon (`Image` / `Video` / `Film` for GIF). `+N` badge when `media_count > 1`.
  - Bottom gradient strip: active sort metric value + primary label badge.
- `loading="lazy"`, `decoding="async"`, fixed intrinsic ratio to avoid CLS.
- Click opens `MediaDetailDialog` for that post.
- Empty state: "No media posts match the current filters."

## 4. Media-aware Overview block at top of tab

Small 3-card row above the grid (computed from the *currently filtered media set*):

- **Media share** — `mediaCount / filteredTotal` as a percentage.
- **Median Quality lift vs non-media** — single number, neutral color, with directional caption.
- **Top media format by median Quality** — `photo` / `video` / `gif`, with `n=` count and "low confidence" tag if any bucket has `n<5`.

These reuse `OverviewView` card primitives where practical; otherwise inline a lightweight stat card local to the Media view.

## 5. Detail modal (`MediaDetailDialog.tsx`, new)

- Built on `components/ui/dialog`. Opened in-app, no route change.
- Two-column layout on `md+`, stacked on mobile:
  - **Left — media viewer**:
    - Photo: `<img>` with `object-contain`, max viewport height.
    - Video: `<video controls poster=thumb_url>` using highest-bitrate MP4 from `video_info.variants`.
    - GIF: `<video autoplay muted loop playsinline>` (X serves GIFs as MP4).
    - Thumbnail strip beneath when `media_count > 1` for switching items.
  - **Right — context & metrics**:
    - Account handle + display name, posted-at, link to original tweet (new tab).
    - Full tweet text.
    - Metrics block reusing `ScoreCell` so each score is clickable to its existing `ScoreBreakdownDialog`:
      - Raw counts: Views, Likes, Replies, Retweets, Quotes, Bookmarks.
      - Rates: ER, WER.
      - Scores: Quality, Overall, Idea, Virality, Conversation, Saved, Reach, Amplification.
      - **Media Lift** value vs current baseline, with the proxy caveat in a small `Info` tooltip.
    - Labels (`LabelBadge`), reuse recommendation (`ReuseBadge`), hook / format / content-job tags.

## 6. Carry media through normalization

Extend `NormalizedPost` (in `types.ts`) with `media: MediaItem[]`:

```ts
type MediaItem = {
  type: "photo" | "video" | "gif";
  thumb_url: string;       // media_url_https
  display_url?: string;    // best MP4 variant for video/gif, else media_url_https
  width?: number;
  height?: number;
};
```

In `normalize.ts`, map each entry of `extended_entities.media` (fallback `entities.media`) into `MediaItem`. Existing `has_media` and `media_count` stay as-is. No scoring changes — `MediaItem` is render-only metadata.

Re-export `MediaItem` from `src/lib/twitter-analytics/index.ts`.

## 7. Wording & guardrails

- Header copy under the tab title:
  > "Posts with images, videos, or GIFs. Media Lift compares each post to the median non-media post in your current filter — it's a directional proxy, not proof of causation."
- The Media Lift caption appears in: tab header, sort label tooltip, detail modal metric label.
- If filtered baseline sample is small (<20), append "(low-confidence baseline)" to all Media Lift values.

## Out of scope

- New per-image scoring (sharpness, faces, OCR, color palette).
- AI captioning or visual similarity clustering.
- Bulk side-by-side comparison of multiple media posts.
- Downloading the raw media files.

## File map

- **Modify**: `src/lib/twitter-analytics/types.ts`, `src/lib/twitter-analytics/normalize.ts`, `src/lib/twitter-analytics/index.ts`, `src/routes/index.tsx`.
- **Create**: `src/components/dashboard/MediaView.tsx` (tab container + Media Lift baseline + 3-card stats + grid wiring), `src/components/dashboard/MediaGrid.tsx`, `src/components/dashboard/MediaDetailDialog.tsx`.

## Verification

- Load the existing sample JSON, open Media tab, confirm:
  - Header count matches `filtered.has_media` length.
  - Grid renders photos, videos (play icon), GIFs (looping), and `+N` for multi-media posts.
  - Sorting by each dimension changes order; default is Media Lift desc.
  - Clicking a tile opens modal; modal shows tweet, media, all metrics, opens Score Breakdown.
  - Filters in `FilterBar` narrow the grid; baseline label switches to "low-confidence" when non-media set is small.
  - No console errors; other tabs unchanged.
