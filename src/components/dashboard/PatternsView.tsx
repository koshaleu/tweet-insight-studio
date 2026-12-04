import type { ScoredPost } from "@/lib/twitter-analytics";
import { useMemo, useState } from "react";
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

type MetricKey =
  | "medianViews"
  | "medianER"
  | "medianWER"
  | "medianQuality"
  | "medianIdea"
  | "medianAmp"
  | "medianConvo";

const METRICS: { key: MetricKey; label: string; fmt: (v: number) => string }[] = [
  { key: "medianQuality", label: "Median Quality", fmt: fmtScore },
  { key: "medianViews", label: "Median Views", fmt: fmtCompact },
  { key: "medianER", label: "Median ER", fmt: (v) => fmtPct(v, 2) },
  { key: "medianWER", label: "Median WER", fmt: (v) => fmtPct(v, 2) },
  { key: "medianIdea", label: "Median Idea", fmt: fmtScore },
  { key: "medianAmp", label: "Median Amp", fmt: fmtScore },
  { key: "medianConvo", label: "Median Convo", fmt: fmtScore },
];

function quantile(sorted: number[], q: number): number {
  if (sorted.length === 0) return 0;
  const pos = (sorted.length - 1) * q;
  const lo = Math.floor(pos);
  const hi = Math.ceil(pos);
  if (lo === hi) return sorted[lo];
  return sorted[lo] + (sorted[hi] - sorted[lo]) * (pos - lo);
}

function mean(nums: number[]): number {
  if (nums.length === 0) return 0;
  return nums.reduce((a, b) => a + b, 0) / nums.length;
}

interface Row {
  key: string;
  count: number;
  medianViews: number;
  medianER: number;
  medianWER: number;
  medianQuality: number;
  medianIdea: number;
  medianAmp: number;
  medianConvo: number;
  // distribution of selected metric is computed at render time
  views_p75: number;
  views_mean: number;
  views_max: number;
}

function summarize(ps: ScoredPost[]): Omit<Row, "key"> {
  const viewsSorted = [...ps.map((p) => p.views)].sort((a, b) => a - b);
  return {
    count: ps.length,
    medianViews: quantile(viewsSorted, 0.5),
    medianER: quantile(
      [...ps.map((p) => p.engagement_rate)].sort((a, b) => a - b),
      0.5,
    ),
    medianWER: quantile(
      [...ps.map((p) => p.weighted_engagement_rate)].sort((a, b) => a - b),
      0.5,
    ),
    medianQuality: quantile(
      [...ps.map((p) => p.quality_score)].sort((a, b) => a - b),
      0.5,
    ),
    medianIdea: quantile(
      [...ps.map((p) => p.idea_quality_score)].sort((a, b) => a - b),
      0.5,
    ),
    medianAmp: quantile(
      [...ps.map((p) => p.amplification_score)].sort((a, b) => a - b),
      0.5,
    ),
    medianConvo: quantile(
      [...ps.map((p) => p.conversation_score)].sort((a, b) => a - b),
      0.5,
    ),
    views_p75: quantile(viewsSorted, 0.75),
    views_mean: mean(ps.map((p) => p.views)),
    views_max: ps.reduce((m, p) => Math.max(m, p.views), 0),
  };
}

function aggregate<T extends string | number>(
  posts: ScoredPost[],
  keyFn: (p: ScoredPost) => T,
  formatKey: (k: T) => string = (k) => String(k),
): Row[] {
  const groups = new Map<T, ScoredPost[]>();
  for (const p of posts) {
    const k = keyFn(p);
    if (!groups.has(k)) groups.set(k, []);
    groups.get(k)!.push(p);
  }
  return Array.from(groups.entries()).map(([k, ps]) => ({
    key: formatKey(k),
    ...summarize(ps),
  }));
}

function bucketize(
  posts: ScoredPost[],
  buckets: { label: string; min: number; max: number }[],
  field: "text_length" | "word_count",
): Row[] {
  return buckets.map((b) => {
    const ps = posts.filter((p) => p[field] >= b.min && p[field] <= b.max);
    return { key: b.label, ...summarize(ps) };
  });
}

const LOW_N = 5;

function ChartTooltip({
  active,
  payload,
  label,
  metric,
  fmt,
}: {
  active?: boolean;
  payload?: { payload: Row }[];
  label?: string;
  metric: MetricKey;
  fmt: (v: number) => string;
}) {
  if (!active || !payload?.length) return null;
  const r = payload[0].payload;
  const lowConf = r.count < LOW_N;
  return (
    <div className="rounded-md border border-border bg-popover p-2 text-xs space-y-1 shadow">
      <div className="font-semibold">{label}</div>
      <div className="font-mono tabular space-y-0.5">
        <div>n = {r.count}</div>
        <div>
          {METRICS.find((m) => m.key === metric)?.label}: {fmt(r[metric])}
        </div>
        <div className="text-muted-foreground border-t border-border/60 pt-1">
          views median {fmtCompact(r.medianViews)} · p75 {fmtCompact(r.views_p75)}
        </div>
        <div className="text-muted-foreground">
          views mean {fmtCompact(r.views_mean)} · max {fmtCompact(r.views_max)}
        </div>
      </div>
      {lowConf && (
        <div className="text-warning text-[10px]">Low sample size. Interpret carefully.</div>
      )}
    </div>
  );
}

function PatternCard({
  title,
  data,
  chart = "bar",
  metric,
  fmt,
}: {
  title: string;
  data: Row[];
  chart?: "bar" | "line";
  metric: MetricKey;
  fmt: (v: number) => string;
}) {
  return (
    <div className="rounded-lg border border-border bg-card/40 p-4">
      <div className="mb-3 flex items-baseline justify-between">
        <h3 className="font-display text-sm uppercase tracking-wider text-muted-foreground">
          {title}
        </h3>
        <span className="text-[10px] text-muted-foreground">
          {METRICS.find((m) => m.key === metric)?.label}
        </span>
      </div>
      <div className="h-48">
        <ResponsiveContainer width="100%" height="100%">
          {chart === "bar" ? (
            <BarChart data={data} margin={{ top: 14, right: 4, bottom: 0, left: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="var(--color-border)" />
              <XAxis dataKey="key" tick={{ fontSize: 10, fill: "var(--color-muted-foreground)" }} />
              <YAxis
                tick={{ fontSize: 10, fill: "var(--color-muted-foreground)" }}
                tickFormatter={fmt}
                width={48}
              />
              <Tooltip content={<ChartTooltip metric={metric} fmt={fmt} />} />
              <Bar dataKey={metric} radius={[4, 4, 0, 0]}>
                {data.map((r, i) => (
                  <Cell
                    key={i}
                    fill={`var(--color-chart-${(i % 5) + 1})`}
                    opacity={r.count < LOW_N ? 0.35 : 1}
                  />
                ))}
              </Bar>
            </BarChart>
          ) : (
            <LineChart data={data} margin={{ top: 14, right: 4, bottom: 0, left: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="var(--color-border)" />
              <XAxis dataKey="key" tick={{ fontSize: 10, fill: "var(--color-muted-foreground)" }} />
              <YAxis
                tick={{ fontSize: 10, fill: "var(--color-muted-foreground)" }}
                tickFormatter={fmt}
                width={48}
              />
              <Tooltip content={<ChartTooltip metric={metric} fmt={fmt} />} />
              <Line
                type="monotone"
                dataKey={metric}
                stroke="var(--color-chart-1)"
                strokeWidth={2}
                dot={false}
              />
            </LineChart>
          )}
        </ResponsiveContainer>
      </div>
      <div className="mt-2 flex flex-wrap gap-x-3 gap-y-1 text-[10px] text-muted-foreground font-mono tabular">
        {data.map((r) => (
          <span
            key={r.key}
            className={r.count < LOW_N ? "text-warning" : ""}
            title={r.count < LOW_N ? "Low sample size. Interpret carefully." : undefined}
          >
            {r.key}: n={r.count}
          </span>
        ))}
      </div>
    </div>
  );
}

export function PatternsView({ posts }: { posts: ScoredPost[] }) {
  const [metric, setMetric] = useState<MetricKey>("medianQuality");
  const fmt = METRICS.find((m) => m.key === metric)!.fmt;

  const byMedia = useMemo(
    () => aggregate(posts, (p) => (p.has_media ? "With media" : "Text only")),
    [posts],
  );
  const byQuote = useMemo(
    () => aggregate(posts, (p) => (p.is_quote_status ? "Quote" : "Original")),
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
    return DOW.map(
      (d) =>
        ag.find((a) => a.key === d) ?? {
          key: d,
          count: 0,
          medianViews: 0,
          medianER: 0,
          medianWER: 0,
          medianQuality: 0,
          medianIdea: 0,
          medianAmp: 0,
          medianConvo: 0,
          views_p75: 0,
          views_mean: 0,
          views_max: 0,
        },
    );
  }, [posts]);
  const byHook = useMemo(
    () => aggregate(posts, (p) => p.hookType).sort((a, b) => b.count - a.count),
    [posts],
  );
  const byFormat = useMemo(
    () => aggregate(posts, (p) => p.formatType).sort((a, b) => b.count - a.count),
    [posts],
  );
  const byJob = useMemo(
    () => aggregate(posts, (p) => p.contentJob).sort((a, b) => b.count - a.count),
    [posts],
  );
  const byLang = useMemo(
    () =>
      aggregate(posts, (p) => p.lang)
        .sort((a, b) => b.count - a.count)
        .slice(0, 8),
    [posts],
  );

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-2 rounded-lg border border-border bg-card/40 p-3">
        <span className="text-xs uppercase tracking-wider text-muted-foreground">Metric:</span>
        {METRICS.map((m) => (
          <button
            key={m.key}
            onClick={() => setMetric(m.key)}
            className={`rounded-md border px-2.5 py-1 text-xs transition-colors ${
              metric === m.key
                ? "bg-primary text-primary-foreground border-primary"
                : "border-border text-muted-foreground hover:text-foreground"
            }`}
          >
            {m.label}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <PatternCard title="Text length" data={byTextLen} metric={metric} fmt={fmt} />
        <PatternCard title="Word count" data={byWords} metric={metric} fmt={fmt} />
        <PatternCard title="With media vs text only" data={byMedia} metric={metric} fmt={fmt} />
        <PatternCard title="Original vs quote" data={byQuote} metric={metric} fmt={fmt} />
        <PatternCard title="Hook type (heuristic)" data={byHook} metric={metric} fmt={fmt} />
        <PatternCard title="Format type (heuristic)" data={byFormat} metric={metric} fmt={fmt} />
        <PatternCard title="Content job (heuristic)" data={byJob} metric={metric} fmt={fmt} />
        <PatternCard title="Day of week" data={byDow} metric={metric} fmt={fmt} />
        <div className="md:col-span-2">
          <PatternCard title="By month" data={byMonth} chart="line" metric={metric} fmt={fmt} />
        </div>
        <div className="md:col-span-2">
          <PatternCard title="Top languages" data={byLang} metric={metric} fmt={fmt} />
          <p className="mt-2 text-[10px] text-muted-foreground">
            <span className="font-mono">zxx</span> usually means no linguistic content or undefined
            language. Treat this as technical metadata, not a content insight.
          </p>
        </div>
      </div>
    </div>
  );
}
