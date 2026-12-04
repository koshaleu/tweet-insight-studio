import { useMemo, useState } from "react";
import { Info } from "lucide-react";
import type { ScoredPost } from "@/lib/twitter-analytics";
import { MediaGrid, MEDIA_SORTS, type MediaSort } from "./MediaGrid";
import { MediaDetailDialog } from "./MediaDetailDialog";

interface Props {
  filtered: ScoredPost[];
  allPosts: ScoredPost[];
  totalCount: number;
  bookmarksReliable: boolean;
}

function median(values: number[]): number {
  if (values.length === 0) return 0;
  const sorted = [...values].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  return sorted.length % 2 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2;
}

export function MediaView({ filtered, allPosts, totalCount, bookmarksReliable }: Props) {
  const [sort, setSort] = useState<MediaSort>("media_lift");
  const [selected, setSelected] = useState<ScoredPost | null>(null);

  const mediaPosts = useMemo(
    () => filtered.filter((p) => p.has_media && p.media.length > 0),
    [filtered],
  );

  const { baseline, baselineLowConfidence } = useMemo(() => {
    const nonMediaFiltered = filtered.filter((p) => !p.has_media);
    if (nonMediaFiltered.length >= 20) {
      return {
        baseline: median(nonMediaFiltered.map((p) => p.quality_score)),
        baselineLowConfidence: false,
      };
    }
    const nonMediaAll = allPosts.filter((p) => !p.has_media);
    if (nonMediaAll.length === 0) return { baseline: null, baselineLowConfidence: true };
    return {
      baseline: median(nonMediaAll.map((p) => p.quality_score)),
      baselineLowConfidence: true,
    };
  }, [filtered, allPosts]);

  const stats = useMemo(() => {
    const mediaQuality = mediaPosts.map((p) => p.quality_score);
    const medianMediaQuality = median(mediaQuality);
    const liftMedian = baseline !== null ? medianMediaQuality - baseline : null;

    const buckets: Record<"photo" | "video" | "gif", number[]> = {
      photo: [],
      video: [],
      gif: [],
    };
    for (const p of mediaPosts) {
      const t = p.media[0]?.type;
      if (t) buckets[t].push(p.quality_score);
    }
    let topFormat: { type: string; median: number; n: number } | null = null;
    for (const [type, arr] of Object.entries(buckets)) {
      if (arr.length === 0) continue;
      const m = median(arr);
      if (!topFormat || m > topFormat.median) topFormat = { type, median: m, n: arr.length };
    }
    const lowConfidenceFormat = topFormat ? topFormat.n < 5 : false;

    return {
      share: filtered.length > 0 ? mediaPosts.length / filtered.length : 0,
      liftMedian,
      topFormat,
      lowConfidenceFormat,
    };
  }, [mediaPosts, filtered, baseline]);

  return (
    <div className="space-y-5">
      <div className="space-y-1">
        <div className="flex items-baseline justify-between gap-3 flex-wrap">
          <h2 className="font-display text-lg font-semibold">
            {mediaPosts.length} media posts of {totalCount} total posts
          </h2>
          {!bookmarksReliable && (
            <span className="text-xs text-warning">
              Bookmark data is partial — Saved-based sorts are directional.
            </span>
          )}
        </div>
        <p className="text-sm text-muted-foreground max-w-3xl">
          Posts with images, videos, or GIFs. <strong>Media Lift</strong> compares each post's
          Quality to the median non-media post in your current filter — it&apos;s a directional
          proxy, not proof of causation.
        </p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <div className="rounded-lg border border-border bg-card/40 p-3">
          <div className="text-[10px] uppercase tracking-wider text-muted-foreground">
            Media share
          </div>
          <div className="font-display text-2xl mt-1">{(stats.share * 100).toFixed(1)}%</div>
          <div className="text-xs text-muted-foreground">
            of {filtered.length} filtered posts contain media
          </div>
        </div>
        <div className="rounded-lg border border-border bg-card/40 p-3">
          <div className="text-[10px] uppercase tracking-wider text-muted-foreground flex items-center gap-1">
            Median Quality lift vs non-media
            <span title="Median Quality of media posts minus median Quality of non-media posts in the current filter. Directional proxy.">
              <Info className="size-3" />
            </span>
          </div>
          <div className="font-display text-2xl mt-1 font-mono tabular">
            {stats.liftMedian === null
              ? "—"
              : `${stats.liftMedian >= 0 ? "+" : ""}${stats.liftMedian.toFixed(1)}`}
          </div>
          <div className="text-xs text-muted-foreground">
            {baselineLowConfidence
              ? "low-confidence baseline (small non-media sample)"
              : "based on current filter"}
          </div>
        </div>
        <div className="rounded-lg border border-border bg-card/40 p-3">
          <div className="text-[10px] uppercase tracking-wider text-muted-foreground">
            Top media format by median Quality
          </div>
          <div className="font-display text-2xl mt-1 capitalize">
            {stats.topFormat?.type ?? "—"}
          </div>
          <div className="text-xs text-muted-foreground">
            {stats.topFormat
              ? `median ${stats.topFormat.median.toFixed(1)} · n=${stats.topFormat.n}${
                  stats.lowConfidenceFormat ? " · low confidence" : ""
                }`
              : "no media posts in filter"}
          </div>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-1.5">
        <span className="text-xs uppercase tracking-wider text-muted-foreground mr-1">
          Sort by:
        </span>
        {MEDIA_SORTS.map((s) => (
          <button
            key={s.key}
            onClick={() => setSort(s.key)}
            title={
              s.key === "media_lift"
                ? "Each post's Quality score minus the median Quality of non-media posts in the current filter. Directional proxy."
                : undefined
            }
            className={`rounded-md border px-2.5 py-1 text-xs transition-colors ${
              sort === s.key
                ? "bg-primary text-primary-foreground border-primary"
                : "border-border text-muted-foreground hover:text-foreground"
            }`}
          >
            {s.label}
          </button>
        ))}
      </div>

      <MediaGrid posts={mediaPosts} sort={sort} baseline={baseline} onSelect={setSelected} />

      <MediaDetailDialog
        post={selected}
        baseline={baseline}
        baselineLowConfidence={baselineLowConfidence}
        onClose={() => setSelected(null)}
      />
    </div>
  );
}
