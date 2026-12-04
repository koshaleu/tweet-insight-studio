import { createFileRoute } from "@tanstack/react-router";
import { useCallback, useEffect, useMemo, useState } from "react";
import {
  Download,
  RotateCcw,
  BarChart3,
  Trophy,
  Table2,
  Activity,
  Wrench,
  Images,
  Sun,
  Moon,
  Sparkles,
} from "lucide-react";
import { useTheme } from "@/components/theme-provider";

import { analyze, download, postsToCSV, toCSV } from "@/lib/twitter-analytics";
import { DEMO_POSTS } from "@/lib/twitter-analytics/demo-data";
import type { AnalyticsResult, ScoredPost } from "@/lib/twitter-analytics";
import { UploadZone } from "@/components/dashboard/UploadZone";
import { OverviewView } from "@/components/dashboard/OverviewView";
import { FilterBar } from "@/components/dashboard/FilterBar";
import { RankingTable } from "@/components/dashboard/RankingTable";
import type { RankingDimension } from "@/components/dashboard/RankingTable";
import { PostExplorer } from "@/components/dashboard/PostExplorer";
import { PatternsView } from "@/components/dashboard/PatternsView";
import { DiagnosticsView } from "@/components/dashboard/DiagnosticsView";
import { MediaView } from "@/components/dashboard/MediaView";
import { LibraryPanel } from "@/components/dashboard/LibraryPanel";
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

type Section = "overview" | "rankings" | "explorer" | "patterns" | "media" | "diagnostics";
type Scope = "global" | "per_account";

interface RankingDef {
  key: RankingDimension;
  label: string;
  description: string;
}

const BASE_RANKINGS: RankingDef[] = [
  {
    key: "overall",
    label: "Best Overall",
    description: "Composite of quality, virality, idea, amplification, conversation.",
  },
  {
    key: "quality",
    label: "Highest Quality",
    description: "Engagement quality relative to reach.",
  },
  {
    key: "idea",
    label: "Best Ideas",
    description: "Ideas worth reusing — bookmark- and share-weighted.",
  },
  { key: "viral", label: "Most Viral", description: "Reach + redistribution." },
  {
    key: "discussed",
    label: "Most Discussed",
    description: "Discussion, controversy, emotional activation.",
  },
  { key: "saved", label: "Most Saved", description: "Perceived future utility." },
  {
    key: "underexposed",
    label: "Underexposed Gems",
    description:
      "High-quality posts that did not get proportional reach. Good candidates to rewrite, repost, or expand.",
  },
];

function Dashboard() {
  const { theme, toggle: toggleTheme } = useTheme();
  const [rawData, setRawData] = useState<unknown>(null);
  const [source, setSource] = useState<"file" | "library">("file");

  const [scope, setScope] = useState<Scope>("per_account");
  const [filename, setFilename] = useState<string>("");
  const [error, setError] = useState<string | null>(null);
  const [section, setSection] = useState<Section>("overview");
  const [ranking, setRanking] = useState<RankingDimension>("overall");

  const result = useMemo<AnalyticsResult | null>(() => {
    if (!rawData) return null;
    try {
      const { result: r } = analyze(rawData, { scope });
      if (r.posts.length === 0) return null;
      return r;
    } catch (e) {
      console.error(e);
      return null;
    }
  }, [rawData, scope]);

  const { filters, update, reset, filtered, languages, accounts, allLabels } =
    useFilteredPosts(result);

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
    setRawData(raw);
    setSection("overview");
  }, []);

  useEffect(() => {
    const p = new URLSearchParams(window.location.search);
    if (p.get("src") || p.get("run") || p.get("account")) setSource("library");
  }, []);

  const rankings = useMemo(() => {
    if (!result) return BASE_RANKINGS;
    return BASE_RANKINGS.map((r) =>
      r.key === "saved" && !result.summary.bookmark_reliable
        ? {
            ...r,
            label: "Most Saved (partial data)",
            description:
              "Bookmark data is partial. Use this ranking as directional, not definitive.",
          }
        : r,
    );
  }, [result]);

  const resetAll = () => {
    setRawData(null);
    setFilename("");
    setError(null);
    reset();
  };

  const activeRanking = rankings.find((r) => r.key === ranking) ?? rankings[0];

  const exportAll = () => {
    if (!result) return;
    download("posts_scored.csv", postsToCSV(result.posts));
    download("posts_scored.json", JSON.stringify(result.posts, null, 2), "application/json");
    download("summary.json", JSON.stringify(result.summary, null, 2), "application/json");

    const exports: { name: string; key: keyof ScoredPost; filter?: (p: ScoredPost) => boolean }[] =
      [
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
      "id",
      "created_date",
      "account_handle",
      "text",
      "url",
      "views",
      "likes",
      "replies",
      "retweets",
      "quotes",
      "bookmarks",
      "weighted_engagement_rate",
      "quality_score",
      "overall_score",
      "idea_quality_score",
      "virality_score",
      "conversation_score",
      "amplification_score",
      "bookmark_rate_score",
      "reach_score",
      "is_statistically_reliable",
      "primary_post_type",
      "post_labels",
      "reuse_recommendation",
      "hookType",
      "formatType",
      "contentJob",
    ];
    for (const ex of exports) {
      const base = ex.filter ? result.posts.filter(ex.filter) : result.posts;
      const top = [...base].sort((a, b) => Number(b[ex.key]) - Number(a[ex.key])).slice(0, 50);
      download(ex.name, toCSV(top, cols));
    }
  };

  const multiAccount = (result?.summary.detected_accounts.length ?? 0) > 1;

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
          <div className="flex items-center gap-2">
            <button
              onClick={toggleTheme}
              aria-label="Toggle theme"
              title={theme === "dark" ? "Switch to light theme" : "Switch to dark theme"}
              className="inline-flex items-center justify-center rounded-md border border-border p-2 hover:bg-card transition-colors"
            >
              {theme === "dark" ? <Sun className="size-4" /> : <Moon className="size-4" />}
            </button>
            {result && (
              <>
                {multiAccount && (
                  <div className="hidden md:flex items-center gap-1 rounded-md border border-border p-0.5 text-xs">
                    {(["per_account", "global"] as const).map((s) => (
                      <button
                        key={s}
                        onClick={() => setScope(s)}
                        className={`rounded px-2 py-1 transition-colors ${
                          scope === s
                            ? "bg-primary text-primary-foreground"
                            : "text-muted-foreground hover:text-foreground"
                        }`}
                        title={
                          s === "per_account"
                            ? "Percentiles computed within each account."
                            : "Percentiles computed across all uploaded posts."
                        }
                      >
                        {s === "per_account" ? "Per account" : "Global"}
                      </button>
                    ))}
                  </div>
                )}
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
              </>
            )}
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-7xl px-6 py-8 space-y-6">
        {!result ? (
          <div
            className={`mx-auto space-y-6 py-12 ${source === "library" ? "max-w-6xl" : "max-w-2xl"}`}
          >
            <div className="text-center space-y-3">
              <h2 className="font-display text-4xl font-semibold tracking-tight">
                Score every post on what it actually <span className="text-primary">does</span>.
              </h2>
              <p className="text-muted-foreground max-w-lg mx-auto">
                Drop one or more Twitter/X JSON exports. Get separate rankings for popularity,
                quality, utility, virality, conversation, and underexposed gems — and a reuse
                recommendation for each post. Your data stays in the browser.
              </p>
            </div>
            <div className="flex justify-center gap-1 rounded-md border border-border p-0.5 text-sm w-fit mx-auto">
              {(
                [
                  ["file", "Upload JSON"],
                  ["library", "Library"],
                ] as const
              ).map(([k, label]) => (
                <button
                  key={k}
                  onClick={() => setSource(k)}
                  className={`rounded px-3 py-1.5 transition-colors ${
                    source === k
                      ? "bg-primary text-primary-foreground"
                      : "text-muted-foreground hover:text-foreground"
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
            {source === "file" ? (
              <>
                <UploadZone onLoad={handleLoad} error={error} />
                <div className="flex flex-wrap items-center justify-center gap-3">
                  <button
                    type="button"
                    onClick={() => handleLoad(DEMO_POSTS, "demo-dataset.json (2 accounts)")}
                    className="inline-flex items-center gap-2 rounded-md border border-primary/50 bg-primary/10 px-4 py-2 text-sm font-medium text-primary hover:bg-primary/20 transition-colors"
                  >
                    <Sparkles className="size-4" />
                    Try Demo Dataset (24 posts · 2 accounts)
                  </button>
                </div>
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
              </>
            ) : (
              <>
                <LibraryPanel onLoad={handleLoad} />
                {error && (
                  <div className="rounded-md border border-destructive/50 bg-destructive/10 p-3 text-sm">
                    {error}
                  </div>
                )}
              </>
            )}
          </div>
        ) : (
          <>
            <nav className="flex flex-wrap gap-1 border-b border-border">
              {(
                [
                  ["overview", "Overview", BarChart3],
                  ["rankings", "Rankings", Trophy],
                  ["explorer", "Explorer", Table2],
                  ["patterns", "Patterns", Activity],
                  ["media", "Media", Images],
                  ["diagnostics", "Diagnostics", Wrench],
                ] as const
              ).map(([key, label, Icon]) => (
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

            {(section === "rankings" ||
              section === "explorer" ||
              section === "patterns" ||
              section === "media") && (
              <FilterBar
                filters={filters}
                update={update}
                reset={reset}
                languages={languages}
                accounts={accounts}
                allLabels={allLabels}
                matched={filtered.length}
                total={result.posts.length}
              />
            )}

            {section === "rankings" && (
              <div className="space-y-4">
                <div className="flex flex-wrap gap-2">
                  {rankings.map((r) => (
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
                  posts={filtered}
                  dimension={activeRanking.key}
                  bookmarksReliable={result.summary.bookmark_reliable}
                />
              </div>
            )}

            {section === "explorer" && <PostExplorer posts={filtered} />}

            {section === "patterns" && <PatternsView posts={filtered} />}

            {section === "media" && (
              <MediaView
                filtered={filtered}
                allPosts={result.posts}
                totalCount={result.posts.length}
                bookmarksReliable={result.summary.bookmark_reliable}
              />
            )}

            {section === "diagnostics" && <DiagnosticsView result={result} />}
          </>
        )}
      </main>

      <footer className="border-t border-border mt-12">
        <div className="mx-auto max-w-7xl px-6 py-6 text-xs text-muted-foreground space-y-1">
          <div>All scoring happens locally. Nothing is uploaded. Refresh to start over.</div>
          <div>Scores are relative to the currently loaded dataset and filters.</div>
        </div>
      </footer>
    </div>
  );
}
