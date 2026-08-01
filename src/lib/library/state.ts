import type { LibraryAccount } from "./client";

const STATE_KEY = "libraryUiState";

export interface ViewedEntry {
  accountId: string;
  username: string;
  at: number;
}

export interface LibraryUiState {
  runId: string | null;
  lastAccountId: string | null;
  viewed: ViewedEntry[];
}

const EMPTY: LibraryUiState = { runId: null, lastAccountId: null, viewed: [] };

export function loadUiState(): LibraryUiState {
  if (typeof window === "undefined") return EMPTY;
  try {
    const raw = localStorage.getItem(STATE_KEY);
    if (!raw) return EMPTY;
    const parsed = JSON.parse(raw) as Partial<LibraryUiState>;
    return {
      runId: parsed.runId ?? null,
      lastAccountId: parsed.lastAccountId ?? null,
      viewed: Array.isArray(parsed.viewed) ? parsed.viewed.slice(0, 200) : [],
    };
  } catch {
    return EMPTY;
  }
}

export function saveUiState(next: LibraryUiState) {
  if (typeof window === "undefined") return;
  try {
    localStorage.setItem(STATE_KEY, JSON.stringify(next));
  } catch {
    /* ignore */
  }
}

/** In-memory cache so returning from an analysis is instant (cleared on reload). */
const postsCache = new Map<string, unknown[]>();
const accountsCache = new Map<string, LibraryAccount[]>();

export const runPostsCache = {
  get: (runId: string) => postsCache.get(runId),
  set: (runId: string, posts: unknown[]) => void postsCache.set(runId, posts),
};

export const runAccountsCache = {
  get: (runId: string) => accountsCache.get(runId),
  set: (runId: string, accounts: LibraryAccount[]) => void accountsCache.set(runId, accounts),
};
