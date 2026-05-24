import { useState } from "react";
import type { ScoredPost } from "@/lib/twitter-analytics";
import { fmtCompact, fmtPct, fmtScore, SCORE_TOOLTIPS } from "./format";
import { X } from "lucide-react";

interface Props {
  post: ScoredPost;
  scoreKey: keyof ScoredPost;
}

export function ScoreCell({ post, scoreKey }: Props) {
  const [open, setOpen] = useState(false);
  const value = Number(post[scoreKey]);
  const breakdown = post.breakdowns?.[scoreKey as string];

  return (
    <>
      <button
        onClick={() => breakdown && setOpen(true)}
        title={SCORE_TOOLTIPS[scoreKey as string]}
        className="font-mono tabular text-primary hover:underline"
      >
        {fmtScore(value)}
      </button>
      {open && breakdown && (
        <div
          className="fixed inset-0 z-50 grid place-items-center bg-background/80 backdrop-blur-sm p-4"
          onClick={() => setOpen(false)}
        >
          <div
            className="w-full max-w-lg rounded-lg border border-border bg-card p-5 shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <div className="text-xs uppercase tracking-wider text-muted-foreground">
                  Score breakdown
                </div>
                <div className="font-display text-xl font-semibold mt-1">
                  {breakdown.scoreName} ·{" "}
                  <span className="text-primary tabular">{fmtScore(breakdown.finalScore)}</span>
                </div>
                <p className="text-xs text-muted-foreground mt-1">
                  {SCORE_TOOLTIPS[scoreKey as string]}
                </p>
              </div>
              <button
                onClick={() => setOpen(false)}
                className="text-muted-foreground hover:text-foreground"
              >
                <X className="size-4" />
              </button>
            </div>

            <div className="mt-4 space-y-2">
              {breakdown.components.map((c) => (
                <div
                  key={c.name}
                  className={`flex items-center justify-between gap-3 rounded border border-border/60 px-3 py-2 ${
                    c.enabled ? "" : "opacity-50"
                  }`}
                >
                  <div className="min-w-0">
                    <div className="text-sm font-medium">
                      {c.name}{" "}
                      <span className="text-[10px] uppercase tracking-wider text-muted-foreground">
                        weight {c.weight}%
                      </span>
                    </div>
                    {c.note && (
                      <div className="text-[11px] text-warning mt-0.5">{c.note}</div>
                    )}
                  </div>
                  <div className="text-right font-mono text-xs tabular shrink-0">
                    <div className="text-foreground">p{c.percentile.toFixed(0)}</div>
                    <div className="text-muted-foreground">
                      raw {typeof c.rawValue === "number" && c.rawValue < 1 && c.rawValue > 0
                        ? fmtPct(c.rawValue, 3)
                        : fmtCompact(c.rawValue)}
                    </div>
                  </div>
                </div>
              ))}
            </div>

            <div className="mt-4 text-[11px] text-muted-foreground">
              Post: {post.id} ·{" "}
              <a
                href={post.url}
                target="_blank"
                rel="noreferrer noopener"
                className="hover:text-primary underline"
              >
                open on X
              </a>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
