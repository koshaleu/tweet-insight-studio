import { useMemo, useState, useCallback } from "react";
import type {
  AnalyticsResult,
  Filters,
  PostLabel,
  ScoredPost,
} from "@/lib/twitter-analytics";

const ALL_LABELS: PostLabel[] = [
  "Viral Post",
  "High-Quality Post",
  "Conversation Bomb",
  "Underexposed Gem",
  "Utility Post",
  "Regular Post",
];

const DEFAULT_FILTERS: Filters = {
  dateFrom: null,
  dateTo: null,
  lang: "all",
  account: "all",
  media: "all",
  quote: "all",
  minViews: 0,
  labels: [],
  reliableOnly: false,
  hookType: "all",
  formatType: "all",
  search: "",
};

export function useFilteredPosts(result: AnalyticsResult | null) {
  const [filters, setFilters] = useState<Filters>(DEFAULT_FILTERS);

  const languages = useMemo(() => {
    if (!result) return [];
    const set = new Set<string>();
    result.posts.forEach((p) => set.add(p.lang));
    return Array.from(set).sort();
  }, [result]);

  const accounts = useMemo(() => {
    if (!result) return [];
    return result.summary.detected_accounts.map((a) => a.handle);
  }, [result]);

  const filtered = useMemo<ScoredPost[]>(() => {
    if (!result) return [];
    const searchTerms = filters.search.trim()
      ? filters.search.toLowerCase().split(/\s+/).filter(Boolean)
      : null;
    // When searching, bypass all other filters and search across the entire dataset.
    if (searchTerms) {
      return result.posts.filter((p) => {
        const hay = p.text.toLowerCase();
        return searchTerms.every((t) => hay.includes(t));
      });
    }
    const fromTs = filters.dateFrom ? new Date(filters.dateFrom).getTime() : -Infinity;
    const toTs = filters.dateTo
      ? new Date(filters.dateTo).getTime() + 86400000
      : Infinity;
    return result.posts.filter((p) => {
      if (p.created_ts < fromTs || p.created_ts > toTs) return false;
      if (filters.lang !== "all" && p.lang !== filters.lang) return false;
      if (filters.account !== "all" && p.account_handle !== filters.account) return false;
      if (filters.media === "with" && !p.has_media) return false;
      if (filters.media === "without" && p.has_media) return false;
      if (filters.quote === "quote" && !p.is_quote_status) return false;
      if (filters.quote === "original" && p.is_quote_status) return false;
      if (p.views < filters.minViews) return false;
      if (filters.reliableOnly && !p.is_statistically_reliable) return false;
      if (filters.hookType !== "all" && p.hookType !== filters.hookType) return false;
      if (filters.formatType !== "all" && p.formatType !== filters.formatType) return false;
      if (filters.labels.length > 0) {
        const matches = filters.labels.some((l) => p.post_labels.includes(l));
        if (!matches) return false;
      }
      return true;
    });
  }, [result, filters]);

  const update = useCallback(<K extends keyof Filters>(k: K, v: Filters[K]) => {
    setFilters((f) => ({ ...f, [k]: v }));
  }, []);

  const reset = useCallback(() => setFilters(DEFAULT_FILTERS), []);

  return {
    filters,
    setFilters,
    update,
    reset,
    filtered,
    languages,
    accounts,
    allLabels: ALL_LABELS,
  };
}
