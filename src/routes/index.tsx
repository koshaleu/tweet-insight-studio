import { createFileRoute } from "@tanstack/react-router";
import { useCallback, useMemo, useState } from "react";
import { Download, RotateCcw, BarChart3, Trophy, Table2, Activity } from "lucide-react";
import { analyze, download, postsToCSV, toCSV } from "@/lib/twitter-analytics";
import type { AnalyticsResult, ScoredPost } from "@/lib/twitter-analytics";
import { UploadZone } from "@/components/dashboard/UploadZone";
import { OverviewView } from "@/components/dashboard/OverviewView";
import { FilterBar } from "@/components/dashboard/FilterBar";
import { RankingTable } from "@/components/dashboard/RankingTable";
import { PostExplorer } from "@/components/dashboard/PostExplorer";
import { PatternsView } from "@/components/dashboard/PatternsView";
import { useFilteredPosts } from "@/lib/twitter-analytics/use-filters";

export const Route = createFileRoute("/")({
  component: Dashboard,
  head: () => ({
    meta: [
      { title: "Twitter/X Post Analytics" },
      {
        name: "description",
        content:
          "Drop a Twitter/X export and rank your posts by quality, utility, virality and reach — multi-signal scoring in the browser.",
      },
    ],
  }),
});

type Section = "overview" | "rankings" | "explorer" | "patterns";
type RankingKey =
  | "overall_score"
  | "quality_score"
  | "idea_quality_score"
  | "virality_score"
  | "conversation_score"
  | "bookmark_rate_score"
  | "underexposed";

const RANKINGS: { key: RankingKey; label: string; field: keyof ScoredPost | "underexposed"; description: string }[] = [
  { key: "overall_score", label: "Best Overall", field: "overall_score", description: "Composite of quality, amplification, bookmarks, conversation, reach." },
  { key: "quality_score", label: "Highest Quality", field: "quality_score", description: "Engagement quality relative to reach." },
  { key: "idea_quality_score", label: "Best Ideas", field: "idea_quality_score", description: "Ideas worth reusing — bookmark- and share-weighted." },
  { key: "virality_score", label: "Most Viral", field: "virality_score", description: "Reach + redistribution." },
  { key: "conversation_score", label: "Most Discussed", field: "conversation_score", description: "Discussion, controversy, emotional activation." },
  { key: "bookmark_rate_score", label: "Most Saved", field: "bookmark_rate_score", description: "Perceived future utility." },
  { key: "underexposed", label: "Underexposed Gems", field: "underexposed", description: "High-quality posts that did not get proportional reach." },
];

function Dashboard() {
  const [result, setResult] = useState<AnalyticsResult | null>(null);
  const [filename, setFilename] = useState<string>("");
  const [error, setError] = useState<string | null>(null);
  const [section, setSection] = useState<Section>("overview");
  const [ranking, setRanking] = useState<RankingKey>("overall_score");

  const { filters, update, reset, filtered, languages, allLabels } = useFilteredPosts(result);

  const handleLoad = useCallback((raw: unknown, name: string) => {
    setError(null);
    setFilename(name);
    if (raw === null) {
      setError("Could not parse the file. Make sure it is a valid JSON array of Twitter/X posts.");
      return;
    }
    if (!Array.isArray(raw)) {
      setError("Expected a JSON array at the root. Got " + typeof raw + ".");
      return;
    }
    try {
      const { result: r } = analyze(raw);
      if (r.posts.length === 0) {
        setError("No usable posts found in this file.");
        return;
      }
      setResult(r);
      setSection("overview");
    } catch (e) {
      console.error(e);
      setError("Scoring failed. The file is parseable but does not look like a Twitter/X export.");
    }
  }, []);

  const resetAll = () => {
    setResult(null);
    setFilename("");
    setError(null);
    reset();
  };

  const activeRanking = useMemo(
    () => RANKINGS.find((r) => r.key === ranking) ?? RANKINGS[0],
    [ranking],
  );

  const rankingPosts = useMemo(() => {
    if (!result) return [];
    if (activeRanking.field === "underexposed") {
      return filtered.filter((p) => p.post_labels.includes("Underexposed Gem"));
    }
    return filtered;
  }, [result, filtered, activeRanking]);

  const rankingScoreKey: keyof ScoredPost =
    activeRanking.field === "underexposed" ? "quality_score" : (activeRanking.field as keyof ScoredPost);

  const exportAll = () => {
    if (!result) return;
    download("posts_scored.csv", postsToCSV(result.posts));
    download("posts_scored.json", JSON.stringify(result.posts, null, 2), "application/json");
    download("summary.json", JSON.stringify(result.summary, null, 2), "application/json");

    const exports: { name: string; key: keyof ScoredPost; filter?: (p: ScoredPost) => boolean }[] = [
      { name: "top_overall.csv", key: "overall_score" },
      { name: "top_quality.csv", key: "quality_score" },
      { name: "top_ideas.csv", key: "idea_quality_score" },
      { name: "top_viral.csv", key: "virality_score" },
      { name: "top_conversation.csv", key: "conversation_score" },
      { name: "top_bookmarked.csv", key: "bookmark_rate_score" },
      {
        name: "top_underexposed_gems.csv",
        key: "quality_score",
        filter: (p) => p.post_labels.includes("Underexposed Gem"),
      },
    ];
    const cols: (keyof ScoredPost)[] = [
      "id", "created_date", "text", "url", "views", "likes", "replies",
      "retweets", "quotes", "bookmarks", "quality_score", "overall_score",
      "idea_quality_score", "virality_score", "conversation_score",
      "amplification_score", "bookmark_rate_score", "reach_score",
      "is_statistically_reliable", "primary_post_type", "post_labels",
    ];
    for (const ex of exports) {
      const base = ex.filter ? result.posts.filter(ex.filter) : result.posts;
      const top = [...base].sort((a, b) => Number(b[ex.key]) - Number(a[ex.key])).slice(0, 50);
      download(ex.name, toCSV(top, cols));
    }
  };

  return (
    <div className="min-h-screen">
      <header className="border-b border-border">
        <div className="mx-auto max-w-7xl px-6 py-5 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="size-8 rounded-md bg-primary/15 grid place-items-center text-primary">
              <Activity className="size-4" />
            </div>
            <div>
              <h1 className="font-display text-lg font-semibold leading-tight">
                Twitter/X Post Analytics
              </h1>
              <p className="text-xs text-muted-foreground">
                Multi-signal scoring · Popularity ≠ Quality ≠ Utility ≠ Virality
              </p>
            </div>
          </div>
          {result && (
            <div className="flex items-center gap-2">
              <span className="hidden md:inline text-xs font-mono text-muted-foreground tabular truncate max-w-[14rem]">
                {filename}
              </span>
              <button
                onClick={exportAll}
                className="inline-flex items-center gap-1.5 rounded-md bg-primary px-3 py-1.5 text-sm font-medium text-primary-foreground hover:bg-primary/90 transition-colors"
              >
                <Download className="size-4" />
                Export all
              </button>
              <button
                onClick={resetAll}
                className="inline-flex items-center gap-1.5 rounded-md border border-border px-3 py-1.5 text-sm hover:bg-card transition-colors"
              >
                <RotateCcw className="size-4" />
                New file
              </button>
            </div>
          )}
        </div>
      </header>

      <main className="mx-auto max-w-7xl px-6 py-8 space-y-6">
        {!result ? (
          <div className="mx-auto max-w-2xl space-y-6 py-12">
            <div className="text-center space-y-3">
              <h2 className="font-display text-4xl font-semibold tracking-tight">
                Score every post on what it actually <span className="text-primary">does</span>.
              </h2>
              <p className="text-muted-foreground max-w-lg mx-auto">
                Drop a Twitter/X JSON export. Get separate rankings for popularity, quality, utility,
                virality, conversation, and underexposed gems. No upload — your data stays in the browser.
              </p>
            </div>
            <UploadZone onLoad={handleLoad} error={error} />
            <div className="grid grid-cols-2 md:grid-cols-3 gap-3 text-xs text-muted-foreground">
              {[
                ["likes × 1", "weak positive"],
                ["replies × 3", "active participation"],
                ["retweets × 4", "public amplification"],
                ["quotes × 5", "amplification + commentary"],
                ["bookmarks × 6", "future utility"],
                ["log-views percentile", "reach without outliers"],
              ].map(([k, v]) => (
                <div key={k} className="rounded-md border border-border bg-card/40 p-3">
                  <div className="font-mono text-foreground">{k}</div>
                  <div>{v}</div>
                </div>
              ))}
            </div>
          </div>
        ) : (
          <>
            <nav className="flex flex-wrap gap-1 border-b border-border">
              {([
                ["overview", "Overview", BarChart3],
                ["rankings", "Rankings", Trophy],
                ["explorer", "Explorer", Table2],
                ["patterns", "Patterns", Activity],
              ] as const).map(([key, label, Icon]) => (
                <button
                  key={key}
                  onClick={() => setSection(key)}
                  className={`inline-flex items-center gap-2 px-4 py-2.5 text-sm font-medium border-b-2 -mb-px transition-colors ${
                    section === key
                      ? "border-primary text-foreground"
                      : "border-transparent text-muted-foreground hover:text-foreground"
                  }`}
                >
                  <Icon className="size-4" />
                  {label}
                </button>
              ))}
            </nav>

            {section === "overview" && <OverviewView result={result} />}

            {section !== "overview" && (
              <FilterBar
                filters={filters}
                update={update}
                reset={reset}
                languages={languages}
                allLabels={allLabels}
                matched={filtered.length}
                total={result.posts.length}
              />
            )}

            {section === "rankings" && (
              <div className="space-y-4">
                <div className="flex flex-wrap gap-2">
                  {RANKINGS.map((r) => (
                    <button
                      key={r.key}
                      onClick={() => setRanking(r.key)}
                      className={`rounded-md border px-3 py-1.5 text-sm transition-colors ${
                        ranking === r.key
                          ? "bg-primary text-primary-foreground border-primary"
                          : "border-border text-muted-foreground hover:text-foreground hover:border-primary/60"
                      }`}
                    >
                      {r.label}
                    </button>
                  ))}
                </div>
                <p className="text-sm text-muted-foreground">{activeRanking.description}</p>
                <RankingTable
                  posts={rankingPosts}
                  scoreKey={rankingScoreKey}
                  scoreLabel={activeRanking.label.split(" ")[0]}
                />
              </div>
            )}

            {section === "explorer" && <PostExplorer posts={filtered} />}

            {section === "patterns" && <PatternsView posts={filtered} />}
          </>
        )}
      </main>

      <footer className="border-t border-border mt-12">
        <div className="mx-auto max-w-7xl px-6 py-6 text-xs text-muted-foreground">
          All scoring happens locally. Nothing is uploaded. Refresh to start over.
        </div>
      </footer>
    </div>
  );
}
