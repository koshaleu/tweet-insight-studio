import type { Filters, PostLabel } from "@/lib/twitter-analytics";
import { HOOK_TYPES, FORMAT_TYPES } from "@/lib/twitter-analytics";
import { X } from "lucide-react";

interface Props {
  filters: Filters;
  update: <K extends keyof Filters>(k: K, v: Filters[K]) => void;
  reset: () => void;
  languages: string[];
  accounts: string[];
  allLabels: PostLabel[];
  matched: number;
  total: number;
}

export function FilterBar({
  filters,
  update,
  reset,
  languages,
  accounts,
  allLabels,
  matched,
  total,
}: Props) {
  const toggleLabel = (l: PostLabel) => {
    update(
      "labels",
      filters.labels.includes(l)
        ? filters.labels.filter((x) => x !== l)
        : [...filters.labels, l],
    );
  };

  return (
    <div className="rounded-lg border border-border bg-card/40 p-4 space-y-3">
      <div className="flex flex-wrap items-end gap-3">
        <Field label="Search">
          <input
            type="search"
            value={filters.search}
            onChange={(e) => update("search", e.target.value)}
            placeholder="keyword(s)…"
            className="input w-56"
          />
        </Field>
        <Field label="From">
          <input
            type="date"
            value={filters.dateFrom ?? ""}
            onChange={(e) => update("dateFrom", e.target.value || null)}
            className="input"
          />
        </Field>
        <Field label="To">
          <input
            type="date"
            value={filters.dateTo ?? ""}
            onChange={(e) => update("dateTo", e.target.value || null)}
            className="input"
          />
        </Field>
        {accounts.length > 1 && (
          <Field label="Account">
            <select
              value={filters.account}
              onChange={(e) => update("account", e.target.value as Filters["account"])}
              className="input"
            >
              <option value="all">All</option>
              {accounts.map((a) => (
                <option key={a} value={a}>
                  @{a}
                </option>
              ))}
            </select>
          </Field>
        )}
        <Field label="Language">
          <select
            value={filters.lang}
            onChange={(e) => update("lang", e.target.value as Filters["lang"])}
            className="input"
          >
            <option value="all">All</option>
            {languages.map((l) => (
              <option key={l} value={l}>
                {l}
              </option>
            ))}
          </select>
        </Field>
        <Field label="Media">
          <select
            value={filters.media}
            onChange={(e) => update("media", e.target.value as Filters["media"])}
            className="input"
          >
            <option value="all">All</option>
            <option value="with">With media</option>
            <option value="without">Text only</option>
          </select>
        </Field>
        <Field label="Type">
          <select
            value={filters.quote}
            onChange={(e) => update("quote", e.target.value as Filters["quote"])}
            className="input"
          >
            <option value="all">All</option>
            <option value="original">Original</option>
            <option value="quote">Quote</option>
          </select>
        </Field>
        <Field label="Hook">
          <select
            value={filters.hookType}
            onChange={(e) => update("hookType", e.target.value as Filters["hookType"])}
            className="input"
          >
            <option value="all">All</option>
            {HOOK_TYPES.map((h) => (
              <option key={h} value={h}>
                {h}
              </option>
            ))}
          </select>
        </Field>
        <Field label="Format">
          <select
            value={filters.formatType}
            onChange={(e) => update("formatType", e.target.value as Filters["formatType"])}
            className="input"
          >
            <option value="all">All</option>
            {FORMAT_TYPES.map((f) => (
              <option key={f} value={f}>
                {f}
              </option>
            ))}
          </select>
        </Field>
        <Field label="Min views">
          <input
            type="number"
            min={0}
            value={filters.minViews}
            onChange={(e) => update("minViews", Number(e.target.value) || 0)}
            className="input w-28"
          />
        </Field>
        <label className="flex items-center gap-2 text-sm text-muted-foreground select-none cursor-pointer pb-1">
          <input
            type="checkbox"
            checked={filters.reliableOnly}
            onChange={(e) => update("reliableOnly", e.target.checked)}
            className="size-4 accent-primary"
          />
          Statistically reliable only
        </label>
        <button
          onClick={reset}
          className="ml-auto inline-flex items-center gap-1 text-xs text-muted-foreground hover:text-foreground transition-colors"
        >
          <X className="size-3" /> Reset
        </button>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <span className="text-xs uppercase tracking-wider text-muted-foreground">Labels:</span>
        {allLabels.map((l) => {
          const active = filters.labels.includes(l);
          return (
            <button
              key={l}
              onClick={() => toggleLabel(l)}
              className={`rounded-full border px-2 py-0.5 text-[10px] font-medium uppercase tracking-wider transition-colors ${
                active
                  ? "bg-primary text-primary-foreground border-primary"
                  : "border-border text-muted-foreground hover:border-primary/60 hover:text-foreground"
              }`}
            >
              {l}
            </button>
          );
        })}
        <span className="ml-auto text-xs font-mono text-muted-foreground tabular">
          {matched}/{total} posts
        </span>
      </div>
      <style>{`
        .input {
          background: var(--color-input);
          border: 1px solid var(--color-border);
          border-radius: 0.375rem;
          padding: 0.375rem 0.5rem;
          font-size: 0.875rem;
          color: var(--color-foreground);
          color-scheme: dark;
        }
        .input:focus { outline: 2px solid var(--color-ring); outline-offset: 1px; }
      `}</style>
    </div>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="flex flex-col gap-1">
      <span className="text-[10px] font-medium uppercase tracking-wider text-muted-foreground">
        {label}
      </span>
      {children}
    </label>
  );
}
