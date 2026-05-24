import { useMemo, useState } from "react";
import type { ScoredPost } from "@/lib/twitter-analytics";
import { ArrowDown, ArrowUp, ExternalLink } from "lucide-react";
import { fmtCompact, fmtScore, truncate } from "./format";
import { LabelBadge } from "./LabelBadge";

interface Col {
  key: keyof ScoredPost;
  label: string;
  align?: "left" | "right";
  fmt?: (v: number) => string;
}

const COLS: Col[] = [
  { key: "created_date", label: "Date", align: "left" },
  { key: "views", label: "Views", align: "right", fmt: fmtCompact },
  { key: "likes", label: "Likes", align: "right", fmt: fmtCompact },
  { key: "replies", label: "Replies", align: "right", fmt: fmtCompact },
  { key: "retweets", label: "RTs", align: "right", fmt: fmtCompact },
  { key: "quotes", label: "Quotes", align: "right", fmt: fmtCompact },
  { key: "bookmarks", label: "Bkmk", align: "right", fmt: fmtCompact },
  { key: "engagement_rate", label: "ER", align: "right", fmt: (v) => (v * 100).toFixed(2) + "%" },
  { key: "overall_score", label: "Overall", align: "right", fmt: fmtScore },
  { key: "quality_score", label: "Quality", align: "right", fmt: fmtScore },
  { key: "virality_score", label: "Virality", align: "right", fmt: fmtScore },
  { key: "idea_quality_score", label: "Idea", align: "right", fmt: fmtScore },
  { key: "conversation_score", label: "Convo", align: "right", fmt: fmtScore },
  { key: "amplification_score", label: "Amp", align: "right", fmt: fmtScore },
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
                  className={`px-2 py-2 cursor-pointer select-none hover:text-foreground ${
                    c.align === "right" ? "text-right" : "text-left"
                  }`}
                >
                  <span className="inline-flex items-center gap-1">
                    {c.label}
                    {sortKey === c.key &&
                      (dir === "asc" ? <ArrowUp className="size-3" /> : <ArrowDown className="size-3" />)}
                  </span>
                </th>
              ))}
              <th className="px-2 py-2"></th>
            </tr>
          </thead>
          <tbody>
            {rows.map((p) => (
              <tr key={p.id} className="border-t border-border/60 align-top hover:bg-card/40">
                <td className="px-3 py-2 max-w-md">
                  <div className="whitespace-pre-wrap">{truncate(p.text, 160)}</div>
                  {p.post_labels.length > 0 && p.post_labels[0] !== "Regular Post" && (
                    <div className="mt-1 flex flex-wrap gap-1">
                      {p.post_labels.map((l) => (
                        <LabelBadge key={l} label={l} />
                      ))}
                    </div>
                  )}
                </td>
                {COLS.map((c) => {
                  const v = p[c.key];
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
