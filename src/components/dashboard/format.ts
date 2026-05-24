export function fmtInt(n: number): string {
  if (!Number.isFinite(n)) return "0";
  return new Intl.NumberFormat("en-US").format(Math.round(n));
}

export function fmtCompact(n: number): string {
  if (!Number.isFinite(n)) return "0";
  return new Intl.NumberFormat("en-US", { notation: "compact", maximumFractionDigits: 1 }).format(n);
}

export function fmtPct(n: number, digits = 2): string {
  if (!Number.isFinite(n)) return "0%";
  return `${(n * 100).toFixed(digits)}%`;
}

export function fmtScore(n: number): string {
  if (!Number.isFinite(n)) return "0";
  return n.toFixed(1);
}

export function fmtDate(s: string | null | undefined): string {
  if (!s) return "—";
  return s;
}

export function truncate(s: string, n = 140): string {
  if (s.length <= n) return s;
  return s.slice(0, n - 1).trimEnd() + "…";
}
