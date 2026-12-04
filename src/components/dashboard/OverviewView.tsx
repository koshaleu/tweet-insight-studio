import type { AnalyticsResult, ScoredPost } from "@/lib/twitter-analytics";
import { fmtCompact, fmtInt, fmtPct, truncate } from "./format";
import { LabelBadge } from "./LabelBadge";
import { ReuseBadge } from "./ReuseBadge";
import { AlertTriangle, ExternalLink } from "lucide-react";

interface Props {
  result: AnalyticsResult;
}

function Stat({ label, value, sub }: { label: string; value: string; sub?: string }) {
  return (
    <div className="rounded-lg border border-border bg-card/40 p-4">
      <div className="text-[10px] font-medium uppercase tracking-wider text-muted-foreground">
        {label}
      </div>
      <div className="mt-1 font-display text-2xl font-semibold tabular">{value}</div>
      {sub && <div className="mt-0.5 text-xs text-muted-foreground">{sub}</div>}
    </div>
  );
}

function TopPost({
  title,
  post,
  scoreKey,
  scoreLabel,
}: {
  title: string;
  post: ScoredPost;
  scoreKey: keyof ScoredPost;
  scoreLabel?: string;
}) {
  const score = Number(post[scoreKey]);
  return (
    <div className="rounded-lg border border-border bg-card/40 p-4 flex flex-col gap-2">
      <div className="flex items-center justify-between gap-2">
        <span className="text-[10px] font-medium uppercase tracking-wider text-muted-foreground">
          {title}
        </span>
        <span className="font-mono text-sm font-semibold text-primary tabular">
          {scoreLabel ? `${scoreLabel} ` : ""}
          {score.toFixed(1)}
        </span>
      </div>
      <p className="text-sm leading-relaxed text-foreground whitespace-pre-wrap">
        {truncate(post.text, 200)}
      </p>
      <div className="mt-auto flex items-center justify-between text-xs text-muted-foreground font-mono tabular">
        <span>
          {fmtCompact(post.views)} views · {fmtCompact(post.likes)} likes ·{" "}
          {fmtCompact(post.retweets)} RT
        </span>
        <a
          href={post.url}
          target="_blank"
          rel="noreferrer noopener"
          className="inline-flex items-center gap-1 hover:text-primary"
        >
          open <ExternalLink className="size-3" />
        </a>
      </div>
      <div className="flex flex-wrap gap-1">
        {post.post_labels.map((l) => (
          <LabelBadge key={l} label={l} title={post.label_reason} />
        ))}
        <ReuseBadge recommendation={post.reuse_recommendation} />
      </div>
    </div>
  );
}

export function OverviewView({ result }: Props) {
  const { summary, posts } = result;

  const best = (key: keyof ScoredPost) =>
    [...posts].sort((a, b) => Number(b[key]) - Number(a[key]))[0];

  const topOverall = best("overall_score");
  const topQuality = best("quality_score");
  const topViral = best("virality_score");
  const topEfficient = best("weighted_engagement_rate_score");
  const topSaved = summary.bookmark_reliable ? best("bookmark_rate_score") : best("bookmarks");
  const topDiscussed = best("conversation_score");

  const gems = posts.filter((p) => p.post_labels.includes("Underexposed Gem"));
  const topGem = gems.sort((a, b) => b.quality_score - a.quality_score)[0];

  return (
    <div className="space-y-6">
      <div className="rounded-md border border-border/60 bg-card/30 p-3 text-sm text-muted-foreground">
        Views show how far a post traveled. Rates show how strongly it worked on the people who saw
        it. Scores combine multiple signals using percentiles, so viral posts do not automatically
        win every ranking.
      </div>

      {summary.warnings.length > 0 && (
        <div className="rounded-md border border-warning/40 bg-warning/10 p-3 text-sm text-foreground space-y-1">
          {summary.warnings.map((w, i) => (
            <div key={i} className="flex items-start gap-2">
              <AlertTriangle className="size-4 mt-0.5 shrink-0 text-warning" />
              <span>{w}</span>
            </div>
          ))}
        </div>
      )}

      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        <Stat
          label="Total posts"
          value={fmtInt(summary.total_posts)}
          sub={
            summary.date_min && summary.date_max
              ? `${summary.date_min} → ${summary.date_max}`
              : undefined
          }
        />
        <Stat
          label="Total views"
          value={fmtCompact(summary.total_views)}
          sub={`median ${fmtCompact(summary.median_views)}`}
        />
        <Stat
          label="Median ER"
          value={fmtPct(summary.median_engagement_rate)}
          sub={`WER ${fmtPct(summary.median_weighted_engagement_rate)}`}
        />
        <Stat
          label="Bookmark coverage"
          value={fmtPct(summary.bookmark_coverage, 0)}
          sub={
            summary.bookmark_reliable
              ? "reliable"
              : `partial — discounted (nonzero ${fmtPct(summary.bookmark_nonzero_coverage, 0)})`
          }
        />
      </div>

      <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
        <Stat label="Likes" value={fmtCompact(summary.total_likes)} />
        <Stat label="Replies" value={fmtCompact(summary.total_replies)} />
        <Stat label="Retweets" value={fmtCompact(summary.total_retweets)} />
        <Stat label="Quotes" value={fmtCompact(summary.total_quotes)} />
        <Stat label="Bookmarks" value={fmtCompact(summary.total_bookmarks)} />
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {topOverall && <TopPost title="Best overall" post={topOverall} scoreKey="overall_score" />}
        {topQuality && (
          <TopPost title="Highest quality" post={topQuality} scoreKey="quality_score" />
        )}
        {topGem ? (
          <TopPost title="Top underexposed gem" post={topGem} scoreKey="quality_score" />
        ) : (
          <div className="rounded-lg border border-dashed border-border bg-card/20 p-4 text-sm text-muted-foreground flex items-center justify-center">
            No underexposed gems in this dataset.
          </div>
        )}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        {topViral && (
          <TopPost title="Most viral by reach" post={topViral} scoreKey="virality_score" />
        )}
        {topEfficient && (
          <TopPost
            title="Most efficient (WER)"
            post={topEfficient}
            scoreKey="weighted_engagement_rate_score"
          />
        )}
        {topSaved && (
          <TopPost
            title={summary.bookmark_reliable ? "Most saved" : "Most saved (partial data)"}
            post={topSaved}
            scoreKey={summary.bookmark_reliable ? "bookmark_rate_score" : "bookmarks"}
            scoreLabel={summary.bookmark_reliable ? "p" : ""}
          />
        )}
        {topDiscussed && (
          <TopPost title="Most discussed" post={topDiscussed} scoreKey="conversation_score" />
        )}
      </div>
    </div>
  );
}
