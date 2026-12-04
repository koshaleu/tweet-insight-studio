import { useMemo, useState } from "react";
import type { ScoredPost } from "@/lib/twitter-analytics";
import { ArrowDown, ArrowUp, ExternalLink } from "lucide-react";
import { fmtCompact, fmtPct, fmtScore, SCORE_TOOLTIPS, truncate } from "./format";
import { LabelBadge } from "./LabelBadge";
import { ReuseBadge } from "./ReuseBadge";
import { ScoreCell } from "./ScoreCell";

interface Col {
  key: keyof ScoredPost;
  label: string;
  align?: "left" | "right";
  fmt?: (v: number) => string;
  kind?: "text" | "number" | "score";
  tooltip?: string;
}

const COLS: Col[] = [
  { key: "created_date", label: "Date", align: "left", kind: "text" },
  { key: "account_handle", label: "Account", align: "left", kind: "text" },
  { key: "views", label: "Views", align: "right", fmt: fmtCompact, kind: "number" },
  { key: "likes", label: "Likes", align: "right", fmt: fmtCompact, kind: "number" },
  { key: "replies", label: "Replies", align: "right", fmt: fmtCompact, kind: "number" },
  { key: "retweets", label: "RTs", align: "right", fmt: fmtCompact, kind: "number" },
  { key: "quotes", label: "Quotes", align: "right", fmt: fmtCompact, kind: "number" },
  { key: "bookmarks", label: "Bkmk", align: "right", fmt: fmtCompact, kind: "number" },
  {
    key: "engagement_rate",
    label: "ER",
    align: "right",
    fmt: (v) => fmtPct(v, 2),
    kind: "number",
    tooltip: SCORE_TOOLTIPS.engagement_rate,
  },
  {
    key: "weighted_engagement_rate",
    label: "WER",
    align: "right",
    fmt: (v) => fmtPct(v, 2),
    kind: "number",
    tooltip: SCORE_TOOLTIPS.weighted_engagement_rate,
  },
  { key: "overall_score", label: "Overall", align: "right", fmt: fmtScore, kind: "score" },
  { key: "quality_score", label: "Quality", align: "right", fmt: fmtScore, kind: "score" },
  { key: "virality_score", label: "Virality", align: "right", fmt: fmtScore, kind: "score" },
  { key: "idea_quality_score", label: "Idea", align: "right", fmt: fmtScore, kind: "score" },
  { key: "conversation_score", label: "Convo", align: "right", fmt: fmtScore, kind: "score" },
  { key: "amplification_score", label: "Amp", align: "right", fmt: fmtScore, kind: "score" },
];

export function PostExplorer({ posts }: { posts: ScoredPost[] }) {
  const [sortKey, setSortKey] = useState<keyof ScoredPost>("overall_score");
  const [dir, setDir] = useState<"asc" | "desc">("desc");
  const [page, setPage] = useState(0);
  const pageSize = 25;

  const sorted = useMemo(() => {
    const m = dir === "asc" ? 1 : -1;
    return [...posts].sort((a, b) => {
      const av = a[sortKey];
      const bv = b[sortKey];
      if (typeof av === "number" && typeof bv === "number") return (av - bv) * m;
      return String(av).localeCompare(String(bv)) * m;
    });
  }, [posts, sortKey, dir]);

  const totalPages = Math.max(1, Math.ceil(sorted.length / pageSize));
  const safePage = Math.min(page, totalPages - 1);
  const rows = sorted.slice(safePage * pageSize, (safePage + 1) * pageSize);

  const setSort = (k: keyof ScoredPost) => {
    if (k === sortKey) setDir((d) => (d === "asc" ? "desc" : "asc"));
    else {
      setSortKey(k);
      setDir("desc");
    }
    setPage(0);
  };

  return (
    <div className="space-y-3">
      <div className="overflow-x-auto rounded-lg border border-border">
        <table className="w-full text-sm">
          <thead className="bg-card/60 text-left text-xs uppercase tracking-wider text-muted-foreground">
            <tr>
              <th className="px-3 py-2">Post</th>
              {COLS.map((c) => (
                <th
                  key={String(c.key)}
                  onClick={() => setSort(c.key)}
                  title={c.tooltip}
                  className={`px-2 py-2 cursor-pointer select-none hover:text-foreground ${
                    c.align === "right" ? "text-right" : "text-left"
                  }`}
                >
                  <span className="inline-flex items-center gap-1">
                    {c.label}
                    {sortKey === c.key &&
                      (dir === "asc" ? (
                        <ArrowUp className="size-3" />
                      ) : (
                        <ArrowDown className="size-3" />
                      ))}
                  </span>
                </th>
              ))}
              <th className="px-2 py-2">Reuse</th>
              <th className="px-2 py-2"></th>
            </tr>
          </thead>
          <tbody>
            {rows.map((p) => (
              <tr key={p.id} className="border-t border-border/60 align-top hover:bg-card/40">
                <td className="px-3 py-2 max-w-md">
                  <div className="whitespace-pre-wrap">{truncate(p.text, 160)}</div>
                  <div className="mt-1 flex flex-wrap items-center gap-1 text-[10px] text-muted-foreground uppercase tracking-wider">
                    <span>{p.hookType}</span>
                    <span>·</span>
                    <span>{p.formatType}</span>
                  </div>
                  {p.post_labels.length > 0 && p.post_labels[0] !== "Regular Post" && (
                    <div className="mt-1 flex flex-wrap gap-1">
                      {p.post_labels.map((l) => (
                        <LabelBadge key={l} label={l} title={p.label_reason} />
                      ))}
                    </div>
                  )}
                </td>
                {COLS.map((c) => {
                  const v = p[c.key];
                  if (c.kind === "score" && typeof v === "number") {
                    return (
                      <td
                        key={String(c.key)}
                        className={`px-2 py-2 font-mono text-xs tabular ${
                          c.align === "right" ? "text-right" : "text-left"
                        }`}
                      >
                        <ScoreCell post={p} scoreKey={c.key} />
                      </td>
                    );
                  }
                  const display =
                    typeof v === "number" && c.fmt
                      ? c.fmt(v)
                      : typeof v === "number"
                        ? fmtScore(v)
                        : String(v ?? "");
                  return (
                    <td
                      key={String(c.key)}
                      className={`px-2 py-2 font-mono text-xs tabular ${
                        c.align === "right" ? "text-right" : "text-left"
                      }`}
                    >
                      {display}
                    </td>
                  );
                })}
                <td className="px-2 py-2">
                  <ReuseBadge recommendation={p.reuse_recommendation} />
                </td>
                <td className="px-2 py-2">
                  <a
                    href={p.url}
                    target="_blank"
                    rel="noreferrer noopener"
                    className="text-muted-foreground hover:text-primary"
                  >
                    <ExternalLink className="size-4" />
                  </a>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="flex items-center justify-between text-xs text-muted-foreground">
        <span className="font-mono tabular">
          {sorted.length === 0
            ? "0 posts"
            : `${safePage * pageSize + 1}–${Math.min((safePage + 1) * pageSize, sorted.length)} of ${sorted.length}`}
        </span>
        <div className="flex gap-2">
          <button
            disabled={safePage === 0}
            onClick={() => setPage((p) => Math.max(0, p - 1))}
            className="rounded border border-border px-2 py-1 disabled:opacity-40 hover:bg-card"
          >
            Prev
          </button>
          <button
            disabled={safePage >= totalPages - 1}
            onClick={() => setPage((p) => p + 1)}
            className="rounded border border-border px-2 py-1 disabled:opacity-40 hover:bg-card"
          >
            Next
          </button>
        </div>
      </div>
    </div>
  );
}
