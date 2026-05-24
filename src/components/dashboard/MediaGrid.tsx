import { useMemo } from "react";
import { Image as ImageIcon, Video, Film, Play } from "lucide-react";
import type { ScoredPost } from "@/lib/twitter-analytics";
import { LabelBadge } from "./LabelBadge";
import { fmtCompact, fmtPct } from "./format";

export type MediaSort =
  | "media_lift"
  | "overall"
  | "quality"
  | "idea"
  | "viral"
  | "discussed"
  | "saved"
  | "reach"
  | "views"
  | "wer"
  | "recent";

export const MEDIA_SORTS: { key: MediaSort; label: string }[] = [
  { key: "media_lift", label: "Media Lift" },
  { key: "overall", label: "Overall" },
  { key: "quality", label: "Quality" },
  { key: "idea", label: "Idea" },
  { key: "viral", label: "Viral" },
  { key: "discussed", label: "Discussed" },
  { key: "saved", label: "Saved" },
  { key: "reach", label: "Reach" },
  { key: "views", label: "Views" },
  { key: "wer", label: "WER" },
  { key: "recent", label: "Recent" },
];

function getValue(p: ScoredPost, sort: MediaSort, baseline: number | null): number {
  switch (sort) {
    case "media_lift":
      return baseline === null ? p.quality_score : p.quality_score - baseline;
    case "overall":
      return p.overall_score;
    case "quality":
      return p.quality_score;
    case "idea":
      return p.idea_quality_score;
    case "viral":
      return p.virality_score;
    case "discussed":
      return p.conversation_score;
    case "saved":
      return p.bookmark_rate_score;
    case "reach":
      return p.reach_score;
    case "views":
      return p.views;
    case "wer":
      return p.weighted_engagement_rate;
    case "recent":
      return p.created_ts;
  }
}

function formatMetric(value: number, sort: MediaSort): string {
  if (sort === "views") return fmtCompact(value);
  if (sort === "wer") return fmtPct(value, 1);
  if (sort === "recent") return new Date(value).toISOString().slice(0, 10);
  if (sort === "media_lift") return `${value >= 0 ? "+" : ""}${value.toFixed(1)}`;
  return value.toFixed(1);
}

interface Props {
  posts: ScoredPost[];
  sort: MediaSort;
  baseline: number | null;
  onSelect: (post: ScoredPost) => void;
}

export function MediaGrid({ posts, sort, baseline, onSelect }: Props) {
  const sorted = useMemo(() => {
    return [...posts].sort(
      (a, b) => getValue(b, sort, baseline) - getValue(a, sort, baseline),
    );
  }, [posts, sort, baseline]);

  if (sorted.length === 0) {
    return (
      <div className="rounded-md border border-dashed border-border p-8 text-center text-sm text-muted-foreground">
        No media posts match the current filters.
      </div>
    );
  }

  return (
    <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-3">
      {sorted.map((p) => {
        const first = p.media[0];
        if (!first) return null;
        const isVideo = first.type === "video";
        const isGif = first.type === "gif";
        const Icon = isVideo ? Video : isGif ? Film : ImageIcon;
        const value = getValue(p, sort, baseline);
        const label = p.post_labels.find((l) => l !== "Regular Post");
        return (
          <button
            key={p.id}
            onClick={() => onSelect(p)}
            className="group relative aspect-square overflow-hidden rounded-md border border-border bg-card hover:border-primary/60 transition-colors text-left"
          >
            <img
              src={first.thumb_url}
              alt=""
              loading="lazy"
              decoding="async"
              className="absolute inset-0 size-full object-cover transition-transform group-hover:scale-[1.03]"
            />
            <div className="absolute top-2 left-2 flex items-center gap-1">
              <span className="inline-flex items-center gap-1 rounded bg-black/60 text-white px-1.5 py-0.5 text-[10px] uppercase tracking-wider backdrop-blur">
                <Icon className="size-3" />
                {first.type}
              </span>
              {p.media_count > 1 && (
                <span className="rounded bg-black/60 text-white px-1.5 py-0.5 text-[10px] font-mono backdrop-blur">
                  +{p.media_count - 1}
                </span>
              )}
            </div>
            {(isVideo || isGif) && (
              <div className="absolute inset-0 grid place-items-center pointer-events-none">
                <div className="rounded-full bg-black/60 backdrop-blur p-2.5">
                  <Play className="size-5 text-white" fill="currentColor" />
                </div>
              </div>
            )}
            <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/85 via-black/40 to-transparent p-2 pt-8">
              <div className="flex items-center justify-between gap-2">
                <span className="font-mono tabular text-sm text-white">
                  {formatMetric(value, sort)}
                </span>
                {label && <LabelBadge label={label} title={p.label_reason} />}
              </div>
              <div className="mt-1 text-[10px] text-white/70 font-mono truncate">
                {fmtCompact(p.views)} views · {p.created_date}
              </div>
            </div>
          </button>
        );
      })}
    </div>
  );
}
