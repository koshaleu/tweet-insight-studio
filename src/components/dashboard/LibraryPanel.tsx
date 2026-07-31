import { useCallback, useEffect, useRef, useState } from "react";
import { CheckCircle2, Loader2, RefreshCw, Library, AlertCircle } from "lucide-react";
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

interface Props {
  onLoad: (raw: unknown, filename: string) => void;
}

function fmtDate(v?: string | null) {
  if (!v) return "—";
  const d = new Date(v);
  return Number.isNaN(d.getTime()) ? String(v) : d.toLocaleString();
}

export function LibraryPanel({ onLoad }: Props) {
  const [baseUrl, setBaseUrl] = useState("");
  const [key, setKey] = useState("");
  const [status, setStatus] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const [runs, setRuns] = useState<LibraryRun[] | null>(null);
  const [activeRun, setActiveRun] = useState<string | null>(null);
  const [accounts, setAccounts] = useState<LibraryAccount[]>([]);
  const [selected, setSelected] = useState<string[]>([]);

  const autoRan = useRef(false);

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
  }, []);

  const openRun = useCallback(
    async (runId: string, b = baseUrl, k = key) => {
      setError(null);
      setBusy(true);
      setActiveRun(runId);
      setSelected([]);
      try {
        const { accounts: list } = await fetchAccounts(b, k, runId);
        setAccounts(list ?? []);
        setSelected((list ?? []).map((a) => a.id));
      } catch (e) {
        setError(e instanceof Error ? e.message : "Не удалось загрузить аккаунты");
      } finally {
        setBusy(false);
      }
    },
    [baseUrl, key],
  );

  const loadRuns = useCallback(
    async (b = baseUrl, k = key) => {
      setError(null);
      setStatus(null);
      setBusy(true);
      try {
        const { runs: list } = await fetchRuns(b, k);
        setRuns(list ?? []);
        setStatus(`Подключено · прогонов: ${list?.length ?? 0}`);
        saveSettings(b, k);
        return list ?? [];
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

  // deep-link auto load
  useEffect(() => {
    if (autoRan.current) return;
    if (!baseUrl || !key) return;
    const params = new URLSearchParams(window.location.search);
    const run = params.get("run");
    const account = params.get("account");
    if (!run && !account) return;
    autoRan.current = true;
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

  const analyzeSelected = async () => {
    if (selected.length === 0) return;
    setError(null);
    setBusy(true);
    try {
      const data = await fetchBundle(baseUrl, key, { accountIds: selected });
      const names = (data.accounts ?? [])
        .map((a) => `@${a.username ?? ""}`)
        .filter((n) => n.length > 1);
      onLoad(
        data.posts ?? [],
        names.length <= 2
          ? `library: ${names.join(", ") || selected.length + " аккаунтов"}`
          : `library: ${names.length} аккаунтов`,
      );
    } catch (e) {
      setError(e instanceof Error ? e.message : "Не удалось загрузить датасет");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-6">
      <section className="rounded-xl border border-border bg-card/40 p-4 space-y-3">
        <div className="flex items-center gap-2 text-sm font-medium">
          <Library className="size-4 text-primary" />
          Подключение
        </div>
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
        <div className="flex items-center gap-3">
          <button
            onClick={() => void loadRuns()}
            disabled={busy || !baseUrl || !key}
            className="inline-flex items-center gap-1.5 rounded-md bg-primary px-3 py-1.5 text-sm font-medium text-primary-foreground hover:bg-primary/90 disabled:opacity-50 transition-colors"
          >
            {busy ? <Loader2 className="size-4 animate-spin" /> : <RefreshCw className="size-4" />}
            Проверить
          </button>
          {status && (
            <span className="inline-flex items-center gap-1.5 text-xs text-muted-foreground">
              <CheckCircle2 className="size-3.5 text-primary" />
              {status}
            </span>
          )}
        </div>
        {error && (
          <div className="flex items-start gap-2 rounded-md border border-destructive/50 bg-destructive/10 p-3 text-sm">
            <AlertCircle className="size-4 mt-0.5 shrink-0 text-destructive" />
            <span>{error}</span>
          </div>
        )}
      </section>

      {runs && (
        <section className="space-y-2">
          <div className="text-sm font-medium">Прогоны</div>
          {runs.length === 0 && (
            <div className="text-sm text-muted-foreground">Прогонов пока нет.</div>
          )}
          <div className="divide-y divide-border rounded-xl border border-border overflow-hidden">
            {runs.map((r) => (
              <button
                key={r.id}
                onClick={() => void openRun(r.id)}
                className={`w-full text-left px-4 py-3 text-sm transition-colors ${
                  activeRun === r.id ? "bg-primary/10" : "hover:bg-card/60"
                }`}
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-mono text-xs">{r.id.slice(0, 8)}</span>
                  <span className="text-xs text-muted-foreground">{fmtDate(r.created_at)}</span>
                </div>
                <div className="mt-1 text-xs text-muted-foreground flex flex-wrap gap-3">
                  <span>статус: {r.status ?? "—"}</span>
                  <span>
                    аккаунты: {r.accounts_done ?? 0}/{r.accounts_total ?? 0}
                  </span>
                  <span>постов: {r.items_total ?? r.result_count ?? 0}</span>
                  {r.since_date && <span>с {r.since_date}</span>}
                </div>
              </button>
            ))}
          </div>
        </section>
      )}

      {activeRun && (
        <section className="space-y-2">
          <div className="flex items-center justify-between gap-3">
            <div className="text-sm font-medium">Аккаунты прогона</div>
            <div className="flex items-center gap-2 text-xs">
              <button
                className="text-muted-foreground hover:text-foreground"
                onClick={() => setSelected(accounts.map((a) => a.id))}
              >
                Выбрать все
              </button>
              <button
                className="text-muted-foreground hover:text-foreground"
                onClick={() => setSelected([])}
              >
                Снять
              </button>
            </div>
          </div>
          <div className="divide-y divide-border rounded-xl border border-border overflow-hidden">
            {accounts.map((a) => (
              <label
                key={a.id}
                className="flex items-center gap-3 px-4 py-2.5 text-sm hover:bg-card/60 cursor-pointer"
              >
                <input
                  type="checkbox"
                  checked={selected.includes(a.id)}
                  onChange={(e) =>
                    setSelected((prev) =>
                      e.target.checked ? [...prev, a.id] : prev.filter((x) => x !== a.id),
                    )
                  }
                />
                <span className="font-medium">@{a.username ?? a.id.slice(0, 8)}</span>
                <span className="text-xs text-muted-foreground">
                  {a.items_count ?? 0} постов · {a.status ?? "—"}
                </span>
              </label>
            ))}
            {accounts.length === 0 && !busy && (
              <div className="px-4 py-3 text-sm text-muted-foreground">Аккаунтов нет.</div>
            )}
          </div>
          <button
            onClick={() => void analyzeSelected()}
            disabled={busy || selected.length === 0}
            className="inline-flex items-center gap-1.5 rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:bg-primary/90 disabled:opacity-50 transition-colors"
          >
            {busy && <Loader2 className="size-4 animate-spin" />}
            Анализировать выбранные ({selected.length})
          </button>
        </section>
      )}
    </div>
  );
}
