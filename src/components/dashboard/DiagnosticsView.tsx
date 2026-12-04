import type { AnalyticsResult, ScoredPost } from "@/lib/twitter-analytics";
import { useMemo } from "react";
import { fmtCompact, fmtInt, fmtPct } from "./format";

interface Props {
  result: AnalyticsResult;
}

const SCORE_PAIRS: [keyof ScoredPost, keyof ScoredPost, string][] = [
  ["overall_score", "quality_score", "Overall vs Quality"],
  ["overall_score", "virality_score", "Overall vs Virality"],
  ["quality_score", "idea_quality_score", "Quality vs Idea"],
  ["idea_quality_score", "bookmark_rate_score", "Idea vs Bookmark rate"],
  ["conversation_score", "amplification_score", "Convo vs Amp"],
];

function pearson(xs: number[], ys: number[]): number {
  const n = xs.length;
  if (n === 0) return 0;
  const mx = xs.reduce((s, v) => s + v, 0) / n;
  const my = ys.reduce((s, v) => s + v, 0) / n;
  let num = 0;
  let dx = 0;
  let dy = 0;
  for (let i = 0; i < n; i++) {
    const x = xs[i] - mx;
    const y = ys[i] - my;
    num += x * y;
    dx += x * x;
    dy += y * y;
  }
  const den = Math.sqrt(dx * dy);
  return den > 0 ? num / den : 0;
}

const FORMULA_LINES = [
  "ER = (likes + replies + retweets + quotes + bookmarks) / views",
  "Weighted Engagement = likes×1 + replies×3 + retweets×4 + quotes×5 + bookmarks×6",
  "WER = Weighted Engagement / views",
  "Conversation Rate = (replies + quotes) / views",
  "Amplification Rate = (retweets + quotes) / views",
  "Save Rate = bookmarks / views",
  "Reach Score = percentile(log(views))",
  "Adjusted Rate = (actions + globalRate × priorViews) / (views + priorViews), priorViews = max(1000, medianViews × 0.25)",
];

export function DiagnosticsView({ result }: Props) {
  const { summary, posts } = result;

  const correlations = useMemo(
    () =>
      SCORE_PAIRS.map(([a, b, label]) => ({
        label,
        r: pearson(
          posts.map((p) => Number(p[a])),
          posts.map((p) => Number(p[b])),
        ),
      })),
    [posts],
  );

  return (
    <div className="space-y-6">
      <Section title="Data quality">
        <Grid>
          <KV k="Total posts" v={fmtInt(summary.total_posts)} />
          <KV k="With valid views" v={fmtInt(summary.posts_with_valid_views)} />
          <KV k="With valid dates" v={fmtInt(summary.posts_with_valid_dates)} />
          <KV k="With bookmark_count" v={fmtInt(summary.posts_with_bookmark_data)} />
          <KV k="bookmark_count > 0" v={fmtInt(summary.posts_with_bookmark_gt_zero)} />
          <KV k="Duplicates removed" v={fmtInt(summary.duplicates_removed)} />
          <KV
            k="Date range"
            v={
              summary.date_min && summary.date_max
                ? `${summary.date_min} → ${summary.date_max}`
                : "—"
            }
          />
          <KV
            k="Detected accounts"
            v={
              summary.detected_accounts.length
                ? summary.detected_accounts.map((a) => `@${a.handle} (${a.count})`).join(", ")
                : "—"
            }
          />
          <KV
            k="Languages"
            v={summary.languages
              .map((l) => `${l.lang} (${l.count})`)
              .slice(0, 8)
              .join(", ")}
          />
        </Grid>
      </Section>

      <Section title="Bookmark reliability">
        <div className="text-sm text-foreground space-y-1">
          <div>
            Coverage: <span className="font-mono">{fmtPct(summary.bookmark_coverage, 1)}</span> ·
            non-zero coverage:{" "}
            <span className="font-mono">{fmtPct(summary.bookmark_nonzero_coverage, 1)}</span>
          </div>
          <div>
            Status:{" "}
            <span className={summary.bookmark_reliable ? "text-chart-2" : "text-warning"}>
              {summary.bookmark_reliable ? "reliable" : "partial / unreliable"}
            </span>{" "}
            (thresholds: coverage ≥ 50% AND non-zero ≥ 30%)
          </div>
          <div className="text-muted-foreground">
            {summary.bookmark_reliable
              ? "Bookmark rate participates in Quality, Idea, Overall and Utility-label logic."
              : "Bookmark weight was discounted and redistributed across retweets, quotes, replies, and likes."}
          </div>
        </div>
      </Section>

      <Section title="Formulas">
        <div className="rounded-md border border-border bg-card/40 p-3 font-mono text-xs whitespace-pre-wrap">
          {FORMULA_LINES.join("\n")}
        </div>
      </Section>

      <Section title="Score correlations">
        <div className="overflow-x-auto rounded-md border border-border">
          <table className="w-full text-sm">
            <thead className="bg-card/60 text-left text-xs uppercase tracking-wider text-muted-foreground">
              <tr>
                <th className="px-3 py-2">Pair</th>
                <th className="px-3 py-2 text-right">Pearson r</th>
                <th className="px-3 py-2 text-left">Reading</th>
              </tr>
            </thead>
            <tbody>
              {correlations.map((c) => (
                <tr key={c.label} className="border-t border-border/60">
                  <td className="px-3 py-2">{c.label}</td>
                  <td className="px-3 py-2 text-right font-mono tabular">{c.r.toFixed(2)}</td>
                  <td className="px-3 py-2 text-muted-foreground">
                    {Math.abs(c.r) > 0.9
                      ? "very high — these scores carry the same signal"
                      : Math.abs(c.r) > 0.7
                        ? "high"
                        : Math.abs(c.r) > 0.4
                          ? "moderate"
                          : "low — scores measure distinct things"}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Section>

      <Section title="Distribution percentiles">
        <div className="overflow-x-auto rounded-md border border-border">
          <table className="w-full text-sm">
            <thead className="bg-card/60 text-left text-xs uppercase tracking-wider text-muted-foreground">
              <tr>
                <th className="px-3 py-2">Metric</th>
                {["p10", "p25", "p50", "p75", "p90", "p95", "p99"].map((p) => (
                  <th key={p} className="px-3 py-2 text-right">
                    {p}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {Object.entries(summary.distributions).map(([k, d]) => {
                const isRate = k.includes("rate");
                const fmt = (v: number) => (isRate ? fmtPct(v, 3) : fmtCompact(v));
                return (
                  <tr key={k} className="border-t border-border/60">
                    <td className="px-3 py-2 font-mono text-xs">{k}</td>
                    <td className="px-3 py-2 text-right font-mono tabular">{fmt(d.p10)}</td>
                    <td className="px-3 py-2 text-right font-mono tabular">{fmt(d.p25)}</td>
                    <td className="px-3 py-2 text-right font-mono tabular">{fmt(d.p50)}</td>
                    <td className="px-3 py-2 text-right font-mono tabular">{fmt(d.p75)}</td>
                    <td className="px-3 py-2 text-right font-mono tabular">{fmt(d.p90)}</td>
                    <td className="px-3 py-2 text-right font-mono tabular">{fmt(d.p95)}</td>
                    <td className="px-3 py-2 text-right font-mono tabular">{fmt(d.p99)}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </Section>

      {summary.detected_accounts.length > 1 && (
        <Section title="Account comparison">
          <div className="overflow-x-auto rounded-md border border-border">
            <table className="w-full text-sm">
              <thead className="bg-card/60 text-left text-xs uppercase tracking-wider text-muted-foreground">
                <tr>
                  <th className="px-3 py-2">Account</th>
                  <th className="px-3 py-2 text-right">Posts</th>
                  <th className="px-3 py-2 text-right">Total views</th>
                  <th className="px-3 py-2 text-right">Median views</th>
                  <th className="px-3 py-2 text-right">Median ER</th>
                  <th className="px-3 py-2 text-right">Median WER</th>
                  <th className="px-3 py-2 text-right">Median Quality</th>
                </tr>
              </thead>
              <tbody>
                {summary.detected_accounts.map((a) => {
                  const ps = posts.filter((p) => p.account_handle === a.handle);
                  const sortedV = [...ps.map((p) => p.views)].sort((x, y) => x - y);
                  const med = (arr: number[]) =>
                    arr.length === 0 ? 0 : arr[Math.floor(arr.length / 2)];
                  return (
                    <tr key={a.handle} className="border-t border-border/60">
                      <td className="px-3 py-2 font-mono">@{a.handle}</td>
                      <td className="px-3 py-2 text-right font-mono tabular">{fmtInt(a.count)}</td>
                      <td className="px-3 py-2 text-right font-mono tabular">
                        {fmtCompact(ps.reduce((s, p) => s + p.views, 0))}
                      </td>
                      <td className="px-3 py-2 text-right font-mono tabular">
                        {fmtCompact(med(sortedV))}
                      </td>
                      <td className="px-3 py-2 text-right font-mono tabular">
                        {fmtPct(
                          med([...ps.map((p) => p.engagement_rate)].sort((x, y) => x - y)),
                          2,
                        )}
                      </td>
                      <td className="px-3 py-2 text-right font-mono tabular">
                        {fmtPct(
                          med([...ps.map((p) => p.weighted_engagement_rate)].sort((x, y) => x - y)),
                          2,
                        )}
                      </td>
                      <td className="px-3 py-2 text-right font-mono tabular">
                        {med([...ps.map((p) => p.quality_score)].sort((x, y) => x - y)).toFixed(1)}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </Section>
      )}
    </div>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="space-y-2">
      <h2 className="font-display text-sm uppercase tracking-wider text-muted-foreground">
        {title}
      </h2>
      {children}
    </div>
  );
}

function Grid({ children }: { children: React.ReactNode }) {
  return <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-2">{children}</div>;
}

function KV({ k, v }: { k: string; v: string }) {
  return (
    <div className="rounded-md border border-border bg-card/40 px-3 py-2 text-sm">
      <div className="text-[10px] uppercase tracking-wider text-muted-foreground">{k}</div>
      <div className="font-mono tabular text-foreground">{v}</div>
    </div>
  );
}
