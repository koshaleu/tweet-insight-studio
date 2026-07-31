export interface LibraryRun {
  id: string;
  since_date?: string | null;
  result_count?: number | null;
  status?: string | null;
  created_at?: string | null;
  finished_at?: string | null;
  accounts_total?: number | null;
  accounts_done?: number | null;
  items_total?: number | null;
}

export interface LibraryAccount {
  id: string;
  run_id?: string | null;
  username?: string | null;
  url?: string | null;
  status?: string | null;
  items_count?: number | null;
  finished_at?: string | null;
  position?: number | null;
}

const BASE_KEY = "libraryBaseUrl";
const KEY_KEY = "libraryKey";

export function loadSettings(): { baseUrl: string; key: string } {
  if (typeof window === "undefined") return { baseUrl: "", key: "" };
  return {
    baseUrl: localStorage.getItem(BASE_KEY) ?? "",
    key: localStorage.getItem(KEY_KEY) ?? "",
  };
}

export function saveSettings(baseUrl: string, key: string) {
  if (typeof window === "undefined") return;
  localStorage.setItem(BASE_KEY, baseUrl);
  localStorage.setItem(KEY_KEY, key);
}

function normalizeBase(baseUrl: string) {
  return baseUrl.trim().replace(/\/+$/, "");
}

async function get<T>(baseUrl: string, key: string, path: string): Promise<T> {
  const url = `${normalizeBase(baseUrl)}${path}`;
  const res = await fetch(url, {
    method: "GET",
    headers: { "X-Library-Key": key },
  });
  if (!res.ok) {
    let detail = "";
    try {
      detail = (await res.text()).slice(0, 200);
    } catch {
      /* ignore */
    }
    throw new Error(`${res.status} ${res.statusText}${detail ? ` — ${detail}` : ""}`);
  }
  return (await res.json()) as T;
}

export function fetchRuns(baseUrl: string, key: string) {
  return get<{ runs: LibraryRun[] }>(baseUrl, key, "/api/public/library/runs");
}

export function fetchAccounts(baseUrl: string, key: string, runId: string) {
  return get<{ accounts: LibraryAccount[] }>(
    baseUrl,
    key,
    `/api/public/library/accounts?runId=${encodeURIComponent(runId)}`,
  );
}

export function fetchDataset(baseUrl: string, key: string, accountId: string) {
  return get<{ account: LibraryAccount; posts: unknown[] }>(
    baseUrl,
    key,
    `/api/public/library/dataset?accountId=${encodeURIComponent(accountId)}`,
  );
}

export function fetchBundle(
  baseUrl: string,
  key: string,
  opts: { runId?: string; accountIds?: string[] },
) {
  const qs = opts.runId
    ? `runId=${encodeURIComponent(opts.runId)}`
    : `accountIds=${encodeURIComponent((opts.accountIds ?? []).join(","))}`;
  return get<{ accounts: LibraryAccount[]; posts: unknown[] }>(
    baseUrl,
    key,
    `/api/public/library/dataset-bundle?${qs}`,
  );
}
