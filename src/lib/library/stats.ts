export interface AccountStats {
  posts: number;
  followers: number | null;
  medianEr: number | null;
  medianViews: number | null;
}

function num(v: unknown): number {
  if (v === null || v === undefined || v === "") return 0;
  const n = typeof v === "number" ? v : parseInt(String(v), 10);
  return Number.isFinite(n) ? n : 0;
}

function median(values: number[]): number | null {
  if (values.length === 0) return null;
  const s = [...values].sort((a, b) => a - b);
  const mid = Math.floor(s.length / 2);
  return s.length % 2 ? s[mid] : (s[mid - 1] + s[mid]) / 2;
}

function handleOf(post: Record<string, unknown>): string {
  const u = post.user as Record<string, unknown> | null | undefined;
  if (!u) return "";
  const core = u.core as Record<string, unknown> | undefined;
  const h = (core?.screen_name ?? u.screen_name ?? "") as string;
  return String(h).toLowerCase();
}

function followersOf(post: Record<string, unknown>): number {
  const u = (post.user ?? {}) as Record<string, unknown>;
  const legacy = (u.legacy ?? {}) as Record<string, unknown>;
  const rel = (u.relationship_counts ?? {}) as Record<string, unknown>;
  return Math.max(
    num(u.followers_count),
    num(legacy.followers_count),
    num(rel.followers),
    num(u.normal_followers_count),
  );
}

/** Group raw library posts by @handle and compute per-account headline stats. */
export function statsByHandle(posts: unknown[]): Map<string, AccountStats> {
  const groups = new Map<string, Record<string, unknown>[]>();
  for (const p of posts) {
    if (!p || typeof p !== "object") continue;
    const post = p as Record<string, unknown>;
    const h = handleOf(post);
    if (!h) continue;
    const list = groups.get(h);
    if (list) list.push(post);
    else groups.set(h, [post]);
  }

  const out = new Map<string, AccountStats>();
  for (const [h, list] of groups) {
    const views: number[] = [];
    const ers: number[] = [];
    let followers = 0;
    for (const post of list) {
      followers = Math.max(followers, followersOf(post));
      const v = num(post.views_count);
      if (v > 0) {
        views.push(v);
        const eng =
          num(post.favorite_count) +
          num(post.reply_count) +
          num(post.retweet_count) +
          num(post.quote_count) +
          num(post.bookmark_count);
        ers.push(eng / v);
      }
    }
    out.set(h, {
      posts: list.length,
      followers: followers > 0 ? followers : null,
      medianEr: median(ers),
      medianViews: median(views),
    });
  }
  return out;
}
