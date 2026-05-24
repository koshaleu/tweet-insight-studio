import { useEffect, useState } from "react";
import { X, ExternalLink, Info } from "lucide-react";
import type { ScoredPost, MediaItem } from "@/lib/twitter-analytics";
import { LabelBadge } from "./LabelBadge";
import { ReuseBadge } from "./ReuseBadge";
import { ScoreCell } from "./ScoreCell";
import { fmtCompact, fmtPct } from "./format";

interface Props {
  post: ScoredPost | null;
  baseline: number | null;
  baselineLowConfidence: boolean;
  onClose: () => void;
}

function MediaView({ item }: { item: MediaItem }) {
  if (item.type === "photo") {
    return (
      <img
        src={item.thumb_url}
        alt=""
        className="max-h-[70vh] w-full object-contain rounded-md bg-black/40"
      />
    );
  }
  if (item.type === "gif") {
    return (
      <video
        src={item.display_url ?? item.thumb_url}
        poster={item.thumb_url}
        autoPlay
        muted
        loop
        playsInline
        className="max-h-[70vh] w-full object-contain rounded-md bg-black/40"
      />
    );
  }
  return (
    <video
      src={item.display_url ?? item.thumb_url}
      poster={item.thumb_url}
      controls
      playsInline
      className="max-h-[70vh] w-full object-contain rounded-md bg-black/40"
    />
  );
}

export function MediaDetailDialog({ post, baseline, baselineLowConfidence, onClose }: Props) {
  const [activeIdx, setActiveIdx] = useState(0);

  useEffect(() => {
    setActiveIdx(0);
  }, [post?.id]);

  useEffect(() => {
    if (!post) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [post, onClose]);

  if (!post) return null;
  const active = post.media[activeIdx] ?? post.media[0];
  const lift = baseline !== null ? post.quality_score - baseline : null;

  return (
    <div
      className="fixed inset-0 z-50 grid place-items-center bg-background/85 backdrop-blur-sm p-4 overflow-y-auto"
      onClick={onClose}
    >
      <div
        className="w-full max-w-6xl my-8 rounded-lg border border-border bg-card shadow-xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-3 p-4 border-b border-border">
          <div className="min-w-0">
            <div className="text-xs uppercase tracking-wider text-muted-foreground">
              Media post
            </div>
            <div className="font-display text-lg font-semibold truncate">
              {post.account_name || "—"}{" "}
              {post.account_handle && (
                <span className="font-mono text-sm text-muted-foreground">
                  @{post.account_handle}
                </span>
              )}
            </div>
            <div className="text-xs text-muted-foreground">
              {post.created_date} · {post.lang.toUpperCase()} · {post.media_count} item
              {post.media_count > 1 ? "s" : ""}
            </div>
          </div>
          <div className="flex items-center gap-2">
            <a
              href={post.url}
              target="_blank"
              rel="noreferrer noopener"
              className="inline-flex items-center gap-1.5 rounded-md border border-border px-2.5 py-1.5 text-xs hover:bg-background transition-colors"
            >
              <ExternalLink className="size-3.5" /> Open on X
            </a>
            <button
              onClick={onClose}
              className="text-muted-foreground hover:text-foreground"
              aria-label="Close"
            >
              <X className="size-5" />
            </button>
          </div>
        </div>

        <div className="grid md:grid-cols-[1.2fr_1fr] gap-5 p-5">
          <div className="space-y-3 min-w-0">
            <MediaView item={active} />
            {post.media.length > 1 && (
              <div className="flex flex-wrap gap-2">
                {post.media.map((m, i) => (
                  <button
                    key={i}
                    onClick={() => setActiveIdx(i)}
                    className={`size-14 rounded overflow-hidden border-2 transition-colors ${
                      i === activeIdx ? "border-primary" : "border-transparent opacity-70 hover:opacity-100"
                    }`}
                  >
                    <img src={m.thumb_url} alt="" className="size-full object-cover" />
                  </button>
                ))}
              </div>
            )}
            <p className="text-sm whitespace-pre-wrap text-foreground">{post.text}</p>
            {post.post_labels.length > 0 && post.post_labels[0] !== "Regular Post" && (
              <div className="flex flex-wrap gap-1.5">
                {post.post_labels.map((l) => (
                  <LabelBadge key={l} label={l} title={post.label_reason} />
                ))}
              </div>
            )}
            <div className="flex flex-wrap items-center gap-2">
              <ReuseBadge recommendation={post.reuse_recommendation} />
              <span className="text-[10px] uppercase tracking-wider text-muted-foreground border border-border rounded px-1.5 py-0.5">
                {post.hookType}
              </span>
              <span className="text-[10px] uppercase tracking-wider text-muted-foreground border border-border rounded px-1.5 py-0.5">
                {post.formatType}
              </span>
              <span className="text-[10px] uppercase tracking-wider text-muted-foreground border border-border rounded px-1.5 py-0.5">
                {post.contentJob}
              </span>
            </div>
          </div>

          <div className="space-y-4">
            <div>
              <div className="text-xs uppercase tracking-wider text-muted-foreground mb-2">
                Raw counts
              </div>
              <div className="grid grid-cols-3 gap-2 text-sm">
                {(
                  [
                    ["Views", post.views],
                    ["Likes", post.likes],
                    ["Replies", post.replies],
                    ["Retweets", post.retweets],
                    ["Quotes", post.quotes],
                    ["Bookmarks", post.bookmarks],
                  ] as const
                ).map(([k, v]) => (
                  <div key={k} className="rounded border border-border/60 p-2">
                    <div className="text-[10px] uppercase tracking-wider text-muted-foreground">
                      {k}
                    </div>
                    <div className="font-mono tabular text-foreground">{fmtCompact(v)}</div>
                  </div>
                ))}
              </div>
            </div>

            <div>
              <div className="text-xs uppercase tracking-wider text-muted-foreground mb-2">
                Rates
              </div>
              <div className="grid grid-cols-2 gap-2 text-sm">
                <div className="rounded border border-border/60 p-2">
                  <div className="text-[10px] uppercase tracking-wider text-muted-foreground">
                    Engagement Rate
                  </div>
                  <div className="font-mono tabular">{fmtPct(post.engagement_rate, 2)}</div>
                </div>
                <div className="rounded border border-border/60 p-2">
                  <div className="text-[10px] uppercase tracking-wider text-muted-foreground">
                    Weighted ER
                  </div>
                  <div className="font-mono tabular">
                    {fmtPct(post.weighted_engagement_rate, 2)}
                  </div>
                </div>
              </div>
            </div>

            <div>
              <div className="text-xs uppercase tracking-wider text-muted-foreground mb-2">
                Scores
              </div>
              <div className="grid grid-cols-2 gap-2 text-sm">
                {(
                  [
                    ["Overall", "overall_score"],
                    ["Quality", "quality_score"],
                    ["Idea", "idea_quality_score"],
                    ["Virality", "virality_score"],
                    ["Conversation", "conversation_score"],
                    ["Amplification", "amplification_score"],
                    ["Saved", "bookmark_rate_score"],
                    ["Reach", "reach_score"],
                  ] as const
                ).map(([k, key]) => (
                  <div
                    key={k}
                    className="rounded border border-border/60 p-2 flex items-center justify-between gap-2"
                  >
                    <div className="text-[10px] uppercase tracking-wider text-muted-foreground">
                      {k}
                    </div>
                    <ScoreCell post={post} scoreKey={key} />
                  </div>
                ))}
              </div>
            </div>

            {lift !== null && (
              <div className="rounded-md border border-primary/30 bg-primary/5 p-3">
                <div className="flex items-center gap-1.5 text-[10px] uppercase tracking-wider text-muted-foreground">
                  Media Lift proxy
                  <span
                    title="Compares this post's Quality to the median non-media post in the current filter. Directional proxy — not proof of causation."
                  >
                    <Info className="size-3" />
                  </span>
                </div>
                <div className="mt-1 font-mono tabular text-lg">
                  <span className={lift >= 0 ? "text-primary" : "text-warning"}>
                    {lift >= 0 ? "+" : ""}
                    {lift.toFixed(1)}
                  </span>{" "}
                  <span className="text-xs text-muted-foreground">vs non-media median</span>
                </div>
                {baselineLowConfidence && (
                  <div className="text-[11px] text-warning mt-1">
                    Low-confidence baseline (small non-media sample).
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
