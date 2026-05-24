import type { ScoredPost } from "@/lib/twitter-analytics";
import { useMemo } from "react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { fmtCompact, fmtPct, fmtScore } from "./format";

const TEXT_BUCKETS = [
  { label: "0–50", min: 0, max: 50 },
  { label: "51–140", min: 51, max: 140 },
  { label: "141–280", min: 141, max: 280 },
  { label: "281–560", min: 281, max: 560 },
  { label: "560+", min: 561, max: Infinity },
];

const WORD_BUCKETS = [
  { label: "0–10", min: 0, max: 10 },
  { label: "11–25", min: 11, max: 25 },
  { label: "26–50", min: 26, max: 50 },
  { label: "51–100", min: 51, max: 100 },
  { label: "100+", min: 101, max: Infinity },
];

const DOW = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

function median(nums: number[]): number {
  if (nums.length === 0) return 0;
  const s = [...nums].sort((a, b) => a - b);
  const m = Math.floor(s.length / 2);
  return s.length % 2 === 0 ? (s[m - 1] + s[m]) / 2 : s[m];
}

function aggregate<T extends string | number>(
  posts: ScoredPost[],
  keyFn: (p: ScoredPost) => T,
  formatKey: (k: T) => string = (k) => String(k),
) {
  const groups = new Map<T, ScoredPost[]>();
  for (const p of posts) {
    const k = keyFn(p);
    if (!groups.has(k)) groups.set(k, []);
    groups.get(k)!.push(p);
  }
  return Array.from(groups.entries()).map(([k, ps]) => ({
    key: formatKey(k),
    count: ps.length,
    medianViews: median(ps.map((p) => p.views)),
    medianEngagement: median(ps.map((p) => p.engagement_rate)),
    medianQuality: median(ps.map((p) => p.quality_score)),
    medianVirality: median(ps.map((p) => p.virality_score)),
  }));
}

function bucketize(
  posts: ScoredPost[],
  buckets: { label: string; min: number; max: number }[],
  field: "text_length" | "word_count",
) {
  return buckets.map((b) => {
    const ps = posts.filter((p) => p[field] >= b.min && p[field] <= b.max);
    return {
      key: b.label,
      count: ps.length,
      medianViews: median(ps.map((p) => p.views)),
      medianEngagement: median(ps.map((p) => p.engagement_rate)),
      medianQuality: median(ps.map((p) => p.quality_score)),
      medianVirality: median(ps.map((p) => p.virality_score)),
    };
  });
}

interface Row {
  key: string;
  count: number;
  medianViews: number;
  medianEngagement: number;
  medianQuality: number;
  medianVirality: number;
}

function PatternCard({
  title,
  data,
  chart = "bar",
  metric = "medianViews",
}: {
  title: string;
  data: Row[];
  chart?: "bar" | "line";
  metric?: "medianViews" | "medianQuality" | "medianEngagement" | "medianVirality";
}) {
  const metricFmt =
    metric === "medianEngagement" ? (v: number) => fmtPct(v, 1) :
    metric === "medianViews" ? (v: number) => fmtCompact(v) :
    (v: number) => fmtScore(v);

  return (
    <div className="rounded-lg border border-border bg-card/40 p-4">
      <div className="mb-3 flex items-baseline justify-between">
        <h3 className="font-display text-sm uppercase tracking-wider text-muted-foreground">
          {title}
        </h3>
        <span className="text-[10px] text-muted-foreground">{metric}</span>
      </div>
      <div className="h-44">
        <ResponsiveContainer width="100%" height="100%">
          {chart === "bar" ? (
            <BarChart data={data} margin={{ top: 4, right: 4, bottom: 0, left: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="var(--color-border)" />
              <XAxis dataKey="key" tick={{ fontSize: 10, fill: "var(--color-muted-foreground)" }} />
              <YAxis tick={{ fontSize: 10, fill: "var(--color-muted-foreground)" }} tickFormatter={metricFmt} width={48} />
              <Tooltip
                contentStyle={{ background: "var(--color-popover)", border: "1px solid var(--color-border)", borderRadius: 6, fontSize: 12 }}
                formatter={(v: number) => metricFmt(v)}
              />
              <Bar dataKey={metric} fill="var(--color-chart-1)" radius={[4, 4, 0, 0]}>
                {data.map((_, i) => (
                  <Cell key={i} fill={`var(--color-chart-${(i % 5) + 1})`} />
                ))}
              </Bar>
            </BarChart>
          ) : (
            <LineChart data={data} margin={{ top: 4, right: 4, bottom: 0, left: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="var(--color-border)" />
              <XAxis dataKey="key" tick={{ fontSize: 10, fill: "var(--color-muted-foreground)" }} />
              <YAxis tick={{ fontSize: 10, fill: "var(--color-muted-foreground)" }} tickFormatter={metricFmt} width={48} />
              <Tooltip
                contentStyle={{ background: "var(--color-popover)", border: "1px solid var(--color-border)", borderRadius: 6, fontSize: 12 }}
                formatter={(v: number) => metricFmt(v)}
              />
              <Line type="monotone" dataKey={metric} stroke="var(--color-chart-1)" strokeWidth={2} dot={false} />
            </LineChart>
          )}
        </ResponsiveContainer>
      </div>
      <div className="mt-2 text-[10px] text-muted-foreground font-mono tabular">
        {data.reduce((s, r) => s + r.count, 0)} posts across {data.length} buckets
      </div>
    </div>
  );
}

export function PatternsView({ posts }: { posts: ScoredPost[] }) {
  const byMedia = useMemo(
    () => aggregate(posts, (p) => (p.has_media ? "With media" : "Text only")),
    [posts],
  );
  const byQuote = useMemo(
    () => aggregate(posts, (p) => (p.is_quote_status ? "Quote" : "Original")),
    [posts],
  );
  const byLang = useMemo(
    () => aggregate(posts, (p) => p.lang).sort((a, b) => b.count - a.count).slice(0, 8),
    [posts],
  );
  const byTextLen = useMemo(() => bucketize(posts, TEXT_BUCKETS, "text_length"), [posts]);
  const byWords = useMemo(() => bucketize(posts, WORD_BUCKETS, "word_count"), [posts]);
  const byMonth = useMemo(
    () =>
      aggregate(
        posts.filter((p) => p.created_ts > 0),
        (p) => p.created_date.slice(0, 7),
      ).sort((a, b) => a.key.localeCompare(b.key)),
    [posts],
  );
  const byDow = useMemo(() => {
    const ag = aggregate(
      posts.filter((p) => p.created_ts > 0),
      (p) => new Date(p.created_ts).getUTCDay(),
      (k) => DOW[Number(k)],
    );
    return DOW.map((d) => ag.find((a) => a.key === d) ?? { key: d, count: 0, medianViews: 0, medianEngagement: 0, medianQuality: 0, medianVirality: 0 });
  }, [posts]);

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
      <PatternCard title="Text length" data={byTextLen} metric="medianViews" />
      <PatternCard title="Text length — engagement rate" data={byTextLen} metric="medianEngagement" />
      <PatternCard title="Word count" data={byWords} metric="medianViews" />
      <PatternCard title="Word count — quality" data={byWords} metric="medianQuality" />
      <PatternCard title="With media vs text only" data={byMedia} metric="medianViews" />
      <PatternCard title="Original vs quote" data={byQuote} metric="medianViews" />
      <PatternCard title="Top languages — median views" data={byLang} metric="medianViews" />
      <PatternCard title="Day of week — median views" data={byDow} metric="medianViews" />
      <div className="md:col-span-2">
        <PatternCard title="By month — median views" data={byMonth} chart="line" metric="medianViews" />
      </div>
      <div className="md:col-span-2">
        <PatternCard title="By month — median quality" data={byMonth} chart="line" metric="medianQuality" />
      </div>
    </div>
  );
}
