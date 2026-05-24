import type { ScoredPost } from "@/lib/twitter-analytics";
import { LabelBadge } from "./LabelBadge";
import { fmtCompact, fmtScore, truncate } from "./format";
import { ExternalLink } from "lucide-react";

interface Props {
  posts: ScoredPost[];
  scoreKey: keyof ScoredPost;
  scoreLabel: string;
  limit?: number;
}

export function RankingTable({ posts, scoreKey, scoreLabel, limit = 50 }: Props) {
  const rows = [...posts]
    .sort((a, b) => Number(b[scoreKey]) - Number(a[scoreKey]))
    .slice(0, limit);

  if (rows.length === 0) {
    return (
      <div className="rounded-md border border-dashed border-border p-8 text-center text-sm text-muted-foreground">
        No posts match the current filters.
      </div>
    );
  }

  return (
    <div className="overflow-x-auto rounded-lg border border-border">
      <table className="w-full text-sm">
        <thead className="bg-card/60 text-left text-xs uppercase tracking-wider text-muted-foreground">
          <tr>
            <th className="px-3 py-2 w-10">#</th>
            <th className="px-3 py-2 w-20 text-right">{scoreLabel}</th>
            <th className="px-3 py-2">Post</th>
            <th className="px-3 py-2 w-24 text-right">Views</th>
            <th className="px-3 py-2 w-20 text-right">Likes</th>
            <th className="px-3 py-2 w-20 text-right">Replies</th>
            <th className="px-3 py-2 w-20 text-right">RTs</th>
            <th className="px-3 py-2 w-20 text-right">Quotes</th>
            <th className="px-3 py-2 w-20 text-right">Bkmk</th>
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
              <td className="px-3 py-3 text-right font-mono font-semibold text-primary">
                {fmtScore(Number(p[scoreKey]))}
              </td>
              <td className="px-3 py-3 max-w-xl">
                <div className="text-foreground whitespace-pre-wrap">{truncate(p.text, 220)}</div>
                <div className="mt-1.5 flex flex-wrap items-center gap-1.5 text-xs text-muted-foreground">
                  <span className="font-mono">{p.created_date || "—"}</span>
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
                        <LabelBadge key={l} label={l} />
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
              <td className="px-3 py-3 text-right font-mono tabular">{fmtCompact(p.bookmarks)}</td>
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
  );
}
