import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  CheckCircle2,
  Loader2,
  RefreshCw,
  Library,
  AlertCircle,
  Play,
  Eye,
  ChevronDown,
  Users,
  Settings2,
} from "lucide-react";
import {
  fetchAccounts,
  fetchBundle,
  fetchDataset,
  fetchRuns,
  loadSettings,
  saveSettings,
  type LibraryAccount,
  type LibraryRun,
} from "@/lib/library/client";
import { loadUiState, saveUiState, runAccountsCache, runPostsCache } from "@/lib/library/state";
import type { ViewedEntry } from "@/lib/library/state";
import { statsByHandle, type AccountStats } from "@/lib/library/stats";
import { fmtCompact, fmtInt, fmtPct } from "./format";

interface Props {
  onLoad: (raw: unknown, filename: string) => void;
}

function fmtDate(v?: string | null) {
  if (!v) return "—";
  const d = new Date(v);
  if (Number.isNaN(d.getTime())) return String(v);
  return d.toLocaleString("ru-RU", {
    day: "numeric",
    month: "long",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  });
}

function ago(ts: number) {
  const m = Math.max(0, Math.round((Date.now() - ts) / 60000));
  if (m < 1) return "только что";
  if (m < 60) return `${m} мин назад`;
  const h = Math.round(m / 60);
  if (h < 24) return `${h} ч назад`;
  return `${Math.round(h / 24)} дн назад`;
}

const VISIBLE_RUNS = 4;

export function LibraryPanel({ onLoad }: Props) {
  const [baseUrl, setBaseUrl] = useState("");
  const [key, setKey] = useState("");
  const [status, setStatus] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [statsBusy, setStatsBusy] = useState(false);
  const [showAllRuns, setShowAllRuns] = useState(false);
  const [showConnection, setShowConnection] = useState(false);

  const [runs, setRuns] = useState<LibraryRun[] | null>(null);
  const [activeRun, setActiveRun] = useState<string | null>(null);
  const [accounts, setAccounts] = useState<LibraryAccount[]>([]);
  const [stats, setStats] = useState<Map<string, AccountStats> | null>(null);

  const ui = useRef(loadUiState());
  const [viewed, setViewed] = useState<ViewedEntry[]>(ui.current.viewed);
  const [lastAccountId, setLastAccountId] = useState<string | null>(ui.current.lastAccountId);
  const autoRan = useRef(false);
  const booted = useRef(false);

  const persist = useCallback(
    (patch: Partial<{ runId: string | null; lastAccountId: string | null; viewed: ViewedEntry[] }>) => {
      ui.current = { ...ui.current, ...patch };
      saveUiState(ui.current);
    },
    [],
  );

  useEffect(() => {
    const s = loadSettings();
    let nextBase = s.baseUrl;
    const params = new URLSearchParams(window.location.search);
    const src = params.get("src");
    if (src) {
      nextBase = src;
      saveSettings(src, s.key);
    }
    setBaseUrl(nextBase);
    setKey(s.key);
    if (!nextBase || !s.key) setShowConnection(true);
  }, []);

  const loadStats = useCallback(
    async (runId: string, b: string, k: string, list: LibraryAccount[]) => {
      const cached = runPostsCache.get(runId);
      if (cached) {
        setStats(statsByHandle(cached));
        return;
      }
      if (list.length === 0) return;
      setStatsBusy(true);
      try {
        const data = await fetchBundle(b, k, { runId });
        runPostsCache.set(runId, data.posts ?? []);
        setStats(statsByHandle(data.posts ?? []));
      } catch {
        setStats(null);
      } finally {
        setStatsBusy(false);
      }
    },
    [],
  );

  const openRun = useCallback(
    async (runId: string, b = baseUrl, k = key) => {
      setError(null);
      setActiveRun(runId);
      persist({ runId });
      setStats(null);

      const cachedAccounts = runAccountsCache.get(runId);
      if (cachedAccounts) {
        setAccounts(cachedAccounts);
        void loadStats(runId, b, k, cachedAccounts);
        return cachedAccounts;
      }
      setAccounts([]);
      setBusy(true);
      try {
        const { accounts: list } = await fetchAccounts(b, k, runId);
        const arr = list ?? [];
        runAccountsCache.set(runId, arr);
        setAccounts(arr);
        void loadStats(runId, b, k, arr);
        return arr;
      } catch (e) {
        setError(e instanceof Error ? e.message : "Не удалось загрузить аккаунты");
        return null;
      } finally {
        setBusy(false);
      }
    },
    [baseUrl, key, loadStats, persist],
  );

  const loadRuns = useCallback(
    async (b = baseUrl, k = key) => {
      setError(null);
      setStatus(null);
      setBusy(true);
      try {
        const { runs: list } = await fetchRuns(b, k);
        const arr = list ?? [];
        setRuns(arr);
        setStatus(`Подключено · прогонов: ${arr.length}`);
        saveSettings(b, k);
        setShowConnection(false);
        return arr;
      } catch (e) {
        setRuns(null);
        setError(e instanceof Error ? e.message : "Ошибка подключения");
        return null;
      } finally {
        setBusy(false);
      }
    },
    [baseUrl, key],
  );

  // restore previous session automatically
  useEffect(() => {
    if (booted.current) return;
    if (!baseUrl || !key) return;
    const params = new URLSearchParams(window.location.search);
    if (params.get("run") || params.get("account")) return;
    booted.current = true;
    void (async () => {
      const list = await loadRuns(baseUrl, key);
      if (!list || list.length === 0) return;
      const saved = ui.current.runId;
      const target = saved && list.some((r) => r.id === saved) ? saved : list[0].id;
      await openRun(target, baseUrl, key);
    })();
  }, [baseUrl, key, loadRuns, openRun]);

  // deep-link auto load
  useEffect(() => {
    if (autoRan.current) return;
    if (!baseUrl || !key) return;
    const params = new URLSearchParams(window.location.search);
    const run = params.get("run");
    const account = params.get("account");
    if (!run && !account) return;
    autoRan.current = true;
    booted.current = true;
    void (async () => {
      await loadRuns(baseUrl, key);
      setBusy(true);
      try {
        if (account) {
          const data = await fetchDataset(baseUrl, key, account);
          onLoad(data.posts ?? [], `library: @${data.account?.username ?? account}`);
        } else if (run) {
          await openRun(run, baseUrl, key);
          const data = await fetchBundle(baseUrl, key, { runId: run });
          onLoad(data.posts ?? [], `library run ${run.slice(0, 8)}`);
        }
      } catch (e) {
        setError(e instanceof Error ? e.message : "Не удалось загрузить датасет");
      } finally {
        setBusy(false);
      }
    })();
  }, [baseUrl, key, loadRuns, openRun, onLoad]);

  const markViewed = (a: LibraryAccount) => {
    const entry: ViewedEntry = {
      accountId: a.id,
      username: a.username ?? a.id.slice(0, 8),
      at: Date.now(),
    };
    const next = [entry, ...viewed.filter((v) => v.accountId !== a.id)].slice(0, 200);
    setViewed(next);
    setLastAccountId(a.id);
    persist({ viewed: next, lastAccountId: a.id });
  };

  const analyzeAccount = async (a: LibraryAccount) => {
    setError(null);
    setBusy(true);
    try {
      const cached = activeRun ? runPostsCache.get(activeRun) : undefined;
      const handle = (a.username ?? "").toLowerCase();
      let posts: unknown[] | null = null;
      if (cached && handle) {
        const mine = cached.filter((p) => {
          const u = (p as { user?: { screen_name?: string; core?: { screen_name?: string } } }).user;
          const h = (u?.core?.screen_name ?? u?.screen_name ?? "").toLowerCase();
          return h === handle;
        });
        if (mine.length > 0) posts = mine;
      }
      if (!posts) {
        const data = await fetchDataset(baseUrl, key, a.id);
        posts = data.posts ?? [];
      }
      markViewed(a);
      onLoad(posts, `library: @${a.username ?? a.id.slice(0, 8)}`);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Не удалось загрузить датасет");
    } finally {
      setBusy(false);
    }
  };

  const viewedMap = useMemo(() => {
    const m = new Map<string, number>();
    for (const v of viewed) m.set(v.accountId, v.at);
    return m;
  }, [viewed]);

  const visibleRuns = runs ? (showAllRuns ? runs : runs.slice(0, VISIBLE_RUNS)) : [];
  const activeRunObj = runs?.find((r) => r.id === activeRun) ?? null;
  const visibleAccounts = useMemo(
    () => accounts.filter((a) => (a.items_count ?? 0) > 0),
    [accounts],
  );
  const nextUnviewed = visibleAccounts.find((a) => !viewedMap.has(a.id));

  return (
    <div className="space-y-5">
      <section className="rounded-xl border border-border bg-card/40">
        <button
          onClick={() => setShowConnection((v) => !v)}
          className="flex w-full items-center gap-2 px-4 py-3 text-sm font-medium"
        >
          <Library className="size-4 text-primary" />
          Подключение
          {status && !showConnection && (
            <span className="inline-flex items-center gap-1.5 text-xs font-normal text-muted-foreground">
              <CheckCircle2 className="size-3.5 text-primary" />
              {status}
            </span>
          )}
          <Settings2 className="size-3.5 ml-auto text-muted-foreground" />
        </button>
        {showConnection && (
          <div className="space-y-3 border-t border-border p-4">
            <div className="grid gap-3 md:grid-cols-2">
              <label className="space-y-1">
                <span className="text-xs text-muted-foreground">Адрес источника</span>
                <input
                  value={baseUrl}
                  onChange={(e) => setBaseUrl(e.target.value)}
                  placeholder="https://example.lovable.app"
                  className="w-full rounded-md border border-border bg-background px-3 py-2 text-sm font-mono"
                />
              </label>
              <label className="space-y-1">
                <span className="text-xs text-muted-foreground">Секретный ключ</span>
                <input
                  value={key}
                  onChange={(e) => setKey(e.target.value)}
                  type="password"
                  placeholder="X-Library-Key"
                  className="w-full rounded-md border border-border bg-background px-3 py-2 text-sm font-mono"
                />
              </label>
            </div>
            <button
              onClick={() => void loadRuns()}
              disabled={busy || !baseUrl || !key}
              className="inline-flex items-center gap-1.5 rounded-md bg-primary px-3 py-1.5 text-sm font-medium text-primary-foreground hover:bg-primary/90 disabled:opacity-50 transition-colors"
            >
              {busy ? <Loader2 className="size-4 animate-spin" /> : <RefreshCw className="size-4" />}
              Проверить
            </button>
          </div>
        )}
      </section>

      {error && (
        <div className="flex items-start gap-2 rounded-md border border-destructive/50 bg-destructive/10 p-3 text-sm">
          <AlertCircle className="size-4 mt-0.5 shrink-0 text-destructive" />
          <span>{error}</span>
        </div>
      )}

      {runs && (
        <div className="grid gap-5 lg:grid-cols-[minmax(0,17rem)_minmax(0,1fr)] items-start">
          {/* Runs */}
          <section className="space-y-2">
            <div className="flex items-center justify-between">
              <div className="text-sm font-medium">Прогоны</div>
              <button
                onClick={() => void loadRuns()}
                disabled={busy}
                className="inline-flex items-center gap-1 text-xs text-muted-foreground hover:text-foreground disabled:opacity-50"
              >
                <RefreshCw className={`size-3.5 ${busy ? "animate-spin" : ""}`} />
                Обновить
              </button>
            </div>
            {runs.length === 0 && (
              <div className="text-sm text-muted-foreground">Прогонов пока нет.</div>
            )}
            <div className="space-y-1.5">
              {visibleRuns.map((r, i) => {
                const active = activeRun === r.id;
                return (
                  <button
                    key={r.id}
                    onClick={() => void openRun(r.id)}
                    className={`w-full rounded-lg border px-3 py-2.5 text-left text-sm transition-colors ${
                      active
                        ? "border-primary bg-primary/10"
                        : "border-border hover:border-primary/50 hover:bg-card/60"
                    }`}
                  >
                    <div className="flex items-center gap-2">
                      {i === 0 && !showAllRuns && (
                        <span className="rounded bg-primary/20 px-1.5 py-0.5 text-[10px] font-medium text-primary">
                          последний
                        </span>
                      )}
                      <span className="text-xs text-muted-foreground">{fmtDate(r.created_at)}</span>
                    </div>
                    <div className="mt-1 flex flex-wrap gap-x-3 text-xs text-muted-foreground">
                      <span className="inline-flex items-center gap-1">
                        <Users className="size-3" />
                        {r.accounts_done ?? 0}/{r.accounts_total ?? 0}
                      </span>
                      <span>{fmtInt(r.items_total ?? r.result_count ?? 0)} постов</span>
                      <span>{r.status ?? "—"}</span>
                    </div>
                  </button>
                );
              })}
            </div>
            {runs.length > VISIBLE_RUNS && (
              <button
                onClick={() => setShowAllRuns((v) => !v)}
                className="inline-flex items-center gap-1 text-xs text-muted-foreground hover:text-foreground"
              >
                <ChevronDown className={`size-3.5 transition-transform ${showAllRuns ? "rotate-180" : ""}`} />
                {showAllRuns ? "Свернуть" : `Показать все (${runs.length})`}
              </button>
            )}
          </section>

          {/* Accounts */}
          <section className="space-y-2 min-w-0">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="text-sm font-medium">
                Аккаунты прогона{" "}
                {activeRunObj && (
                  <span className="text-xs font-normal text-muted-foreground">
                    · {fmtDate(activeRunObj.created_at)}
                  </span>
                )}
              </div>
              {statsBusy && (
                <span className="inline-flex items-center gap-1.5 text-xs text-muted-foreground">
                  <Loader2 className="size-3.5 animate-spin" />
                  считаю метрики…
                </span>
              )}
            </div>

            {nextUnviewed && accounts.length > 0 && (
              <div className="flex items-center justify-between gap-3 rounded-lg border border-border bg-card/40 px-3 py-2 text-xs">
                <span className="text-muted-foreground">
                  Просмотрено {accounts.filter((a) => viewedMap.has(a.id)).length} из{" "}
                  {accounts.length}. Следующий: @{nextUnviewed.username ?? "—"}
                </span>
                <button
                  onClick={() => void analyzeAccount(nextUnviewed)}
                  disabled={busy}
                  className="inline-flex items-center gap-1 rounded-md border border-primary/60 px-2 py-1 font-medium text-primary hover:bg-primary/10 disabled:opacity-50"
                >
                  <Play className="size-3" />
                  Дальше
                </button>
              </div>
            )}

            <div className="divide-y divide-border rounded-xl border border-border overflow-hidden">
              {!activeRun && (
                <div className="px-4 py-6 text-sm text-muted-foreground">
                  Выберите прогон слева.
                </div>
              )}
              {activeRun && accounts.length === 0 && (
                <div className="px-4 py-6 text-sm text-muted-foreground">
                  {busy ? "Загрузка…" : "Аккаунтов нет."}
                </div>
              )}
              {accounts.map((a) => {
                const st = stats?.get((a.username ?? "").toLowerCase());
                const seenAt = viewedMap.get(a.id);
                const isLast = lastAccountId === a.id;
                return (
                  <div
                    key={a.id}
                    className={`group flex flex-wrap items-center gap-x-4 gap-y-1 px-4 py-3 text-sm transition-colors ${
                      isLast ? "bg-primary/10" : seenAt ? "bg-card/30" : "hover:bg-card/60"
                    }`}
                  >
                    <div className="flex min-w-[10rem] items-center gap-2">
                      <span className={`font-medium ${seenAt ? "text-muted-foreground" : ""}`}>
                        @{a.username ?? a.id.slice(0, 8)}
                      </span>
                      {seenAt && (
                        <span
                          title={`Просмотрен ${ago(seenAt)}`}
                          className="inline-flex items-center gap-1 text-[10px] text-muted-foreground"
                        >
                          <Eye className="size-3" />
                          {isLast ? "последний" : ago(seenAt)}
                        </span>
                      )}
                    </div>

                    <div className="flex flex-1 flex-wrap gap-x-5 gap-y-0.5 text-xs text-muted-foreground tabular">
                      <span title="Постов">{fmtInt(a.items_count ?? st?.posts ?? 0)} постов</span>
                      <span title="Фолловеров">
                        {st?.followers != null ? fmtCompact(st.followers) : "—"} фолл.
                      </span>
                      <span title="Медианный ER">
                        ER {st?.medianEr != null ? fmtPct(st.medianEr) : "—"}
                      </span>
                      <span title="Медианные просмотры">
                        {st?.medianViews != null ? fmtCompact(st.medianViews) : "—"} views
                      </span>
                    </div>

                    <button
                      onClick={() => void analyzeAccount(a)}
                      disabled={busy}
                      className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium transition-all disabled:opacity-50 ${
                        seenAt
                          ? "border border-border text-muted-foreground hover:text-foreground"
                          : "bg-primary text-primary-foreground hover:bg-primary/90"
                      }`}
                    >
                      <Play className="size-3" />
                      {seenAt ? "Ещё раз" : "Проанализировать"}
                    </button>
                  </div>
                );
              })}
            </div>
          </section>
        </div>
      )}
    </div>
  );
}
