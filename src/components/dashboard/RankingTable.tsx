import { useMemo, useState } from "react";
import type { ScoredPost } from "@/lib/twitter-analytics";
import { LabelBadge } from "./LabelBadge";
import { ReuseBadge } from "./ReuseBadge";
import { ScoreCell } from "./ScoreCell";
import { fmtCompact, fmtPct, truncate } from "./format";
import { ExternalLink } from "lucide-react";

type Mode = "rate" | "volume" | "balanced";

export type RankingDimension =
  "overall" | "quality" | "idea" | "viral" | "discussed" | "saved" | "underexposed";

interface Props {
  posts: ScoredPost[];
  dimension: RankingDimension;
  limit?: number;
  bookmarksReliable: boolean;
}

const MODE_SUPPORTED: Record<RankingDimension, Mode[]> = {
  overall: ["balanced"],
  quality: ["balanced"],
  idea: ["rate", "balanced"],
  viral: ["rate", "volume", "balanced"],
  discussed: ["rate", "volume", "balanced"],
  saved: ["rate", "volume", "balanced"],
  underexposed: ["balanced"],
};

function rankValue(p: ScoredPost, dim: RankingDimension, mode: Mode): number {
  switch (dim) {
    case "overall":
      return p.overall_score;
    case "quality":
      return p.quality_score;
    case "idea":
      if (mode === "rate") return p.bookmark_rate + p.retweet_rate;
      return p.idea_quality_score;
    case "viral":
      if (mode === "volume") return p.views + p.retweets + p.quotes;
      if (mode === "rate") return p.amplification_rate;
      return p.virality_score;
    case "discussed":
      if (mode === "volume") return p.replies + p.quotes;
      if (mode === "rate") return p.conversation_rate;
      return p.conversation_score;
    case "saved":
      if (mode === "volume") return p.bookmarks;
      if (mode === "rate") return p.bookmark_rate;
      return p.bookmark_rate_score;
    case "underexposed":
      return p.quality_score;
  }
}

function primaryScoreKey(dim: RankingDimension): keyof ScoredPost {
  switch (dim) {
    case "overall":
      return "overall_score";
    case "quality":
      return "quality_score";
    case "idea":
      return "idea_quality_score";
    case "viral":
      return "virality_score";
    case "discussed":
      return "conversation_score";
    case "saved":
      return "bookmark_rate_score";
    case "underexposed":
      return "quality_score";
  }
}

export function RankingTable({ posts, dimension, limit = 50, bookmarksReliable }: Props) {
  const modes = MODE_SUPPORTED[dimension];
  const [mode, setMode] = useState<Mode>(modes.includes("balanced") ? "balanced" : modes[0]);

  const scoreKey = primaryScoreKey(dimension);

  const rows = useMemo(() => {
    let base = posts;
    if (dimension === "underexposed") {
      base = posts.filter((p) => p.post_labels.includes("Underexposed Gem"));
    }
    return [...base]
      .sort((a, b) => rankValue(b, dimension, mode) - rankValue(a, dimension, mode))
      .slice(0, limit);
  }, [posts, dimension, mode, limit]);

  if (rows.length === 0) {
    return (
      <div className="rounded-md border border-dashed border-border p-8 text-center text-sm text-muted-foreground">
        No posts match the current filters.
      </div>
    );
  }

  return (
    <div className="space-y-3">
      {modes.length > 1 && (
        <div className="flex items-center gap-2">
          <span className="text-xs uppercase tracking-wider text-muted-foreground">Rank by:</span>
          {modes.map((m) => (
            <button
              key={m}
              onClick={() => setMode(m)}
              className={`rounded-md border px-2.5 py-1 text-xs uppercase tracking-wider transition-colors ${
                mode === m
                  ? "bg-primary text-primary-foreground border-primary"
                  : "border-border text-muted-foreground hover:text-foreground"
              }`}
            >
              {m}
            </button>
          ))}
          {dimension === "saved" && !bookmarksReliable && (
            <span className="text-xs text-warning">
              Bookmark data is partial. Use this ranking as directional, not definitive.
            </span>
          )}
        </div>
      )}

      <div className="overflow-x-auto rounded-lg border border-border">
        <table className="w-full text-sm">
          <thead className="bg-card/60 text-left text-xs uppercase tracking-wider text-muted-foreground">
            <tr>
              <th className="px-3 py-2 w-10">#</th>
              <th className="px-3 py-2 w-20 text-right">Score</th>
              <th className="px-3 py-2">Post</th>
              <th className="px-3 py-2 w-24 text-right">Views</th>
              <th className="px-3 py-2 w-20 text-right">Likes</th>
              <th className="px-3 py-2 w-20 text-right">Replies</th>
              <th className="px-3 py-2 w-20 text-right">RTs</th>
              <th className="px-3 py-2 w-20 text-right">Quotes</th>
              <th className="px-3 py-2 w-20 text-right">Bkmk</th>
              <th className="px-3 py-2 w-20 text-right">WER</th>
              <th className="px-3 py-2 w-40">Reuse</th>
              <th className="px-3 py-2 w-12"></th>
            </tr>
          </thead>
          <tbody>
            {rows.map((p, i) => (
              <tr
                key={p.id}
                className="border-t border-border/60 align-top hover:bg-card/40 transition-colors"
              >
                <td className="px-3 py-3 font-mono text-xs text-muted-foreground">{i + 1}</td>
                <td className="px-3 py-3 text-right">
                  <ScoreCell post={p} scoreKey={scoreKey} />
                </td>
                <td className="px-3 py-3 max-w-xl">
                  <div className="text-foreground whitespace-pre-wrap">{truncate(p.text, 220)}</div>
                  <div className="mt-1.5 flex flex-wrap items-center gap-1.5 text-xs text-muted-foreground">
                    <span className="font-mono">{p.created_date || "—"}</span>
                    {p.account_handle && (
                      <>
                        <span>·</span>
                        <span className="font-mono">@{p.account_handle}</span>
                      </>
                    )}
                    <span>·</span>
                    <span className="uppercase">{p.lang}</span>
                    {!p.is_statistically_reliable && (
                      <>
                        <span>·</span>
                        <span className="text-warning">low reach</span>
                      </>
                    )}
                    {p.post_labels.length > 0 && p.post_labels[0] !== "Regular Post" && (
                      <span className="ml-1 flex flex-wrap gap-1">
                        {p.post_labels.map((l) => (
                          <LabelBadge key={l} label={l} title={p.label_reason} />
                        ))}
                      </span>
                    )}
                  </div>
                </td>
                <td className="px-3 py-3 text-right font-mono tabular">{fmtCompact(p.views)}</td>
                <td className="px-3 py-3 text-right font-mono tabular">{fmtCompact(p.likes)}</td>
                <td className="px-3 py-3 text-right font-mono tabular">{fmtCompact(p.replies)}</td>
                <td className="px-3 py-3 text-right font-mono tabular">{fmtCompact(p.retweets)}</td>
                <td className="px-3 py-3 text-right font-mono tabular">{fmtCompact(p.quotes)}</td>
                <td className="px-3 py-3 text-right font-mono tabular">
                  {fmtCompact(p.bookmarks)}
                </td>
                <td className="px-3 py-3 text-right font-mono tabular">
                  {fmtPct(p.weighted_engagement_rate, 2)}
                </td>
                <td className="px-3 py-3">
                  <ReuseBadge recommendation={p.reuse_recommendation} />
                </td>
                <td className="px-3 py-3 text-right">
                  <a
                    href={p.url}
                    target="_blank"
                    rel="noreferrer noopener"
                    className="text-muted-foreground hover:text-primary"
                    aria-label="Open post"
                  >
                    <ExternalLink className="size-4" />
                  </a>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
