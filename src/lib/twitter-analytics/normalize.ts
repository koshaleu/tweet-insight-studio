import type { NormalizedPost, RawPost } from "./types";

function toInt(v: unknown): number {
  if (v === null || v === undefined || v === "") return 0;
  const n = typeof v === "number" ? v : parseInt(String(v), 10);
  return Number.isFinite(n) ? n : 0;
}

function stripTcoLinks(text: string): string {
  return text.replace(/https?:\/\/t\.co\/\S+/g, "").trim();
}

function safeDate(s: string | undefined): { iso: string; date: string; ts: number } {
  if (!s) return { iso: "", date: "", ts: 0 };
  const d = new Date(s);
  if (isNaN(d.getTime())) return { iso: s, date: "", ts: 0 };
  const date = d.toISOString().slice(0, 10);
  return { iso: d.toISOString(), date, ts: d.getTime() };
}

export function normalizePost(raw: RawPost): NormalizedPost | null {
  const id = raw.id_str ? String(raw.id_str) : "";
  if (!id) return null;

  const fullText = typeof raw.full_text === "string" ? raw.full_text : "";
  const cleanText = stripTcoLinks(fullText);

  const extMedia = (raw.extended_entities as { media?: unknown[] } | null)?.media;
  const entMedia = (raw.entities as { media?: unknown[] } | null)?.media;
  const media_count = Array.isArray(extMedia)
    ? extMedia.length
    : Array.isArray(entMedia)
      ? entMedia.length
      : 0;
  const has_media = media_count > 0;

  const { iso, date, ts } = safeDate(raw.created_at);

  return {
    id,
    created_at: iso,
    created_date: date,
    created_ts: ts,
    text: fullText,
    url: raw.url ? String(raw.url) : `https://x.com/i/status/${id}`,
    lang: raw.lang ? String(raw.lang) : "und",
    views: toInt(raw.views_count),
    likes: toInt(raw.favorite_count),
    replies: toInt(raw.reply_count),
    retweets: toInt(raw.retweet_count),
    quotes: toInt(raw.quote_count),
    bookmarks: toInt(raw.bookmark_count),
    has_media,
    media_count,
    is_quote_status: Boolean(raw.is_quote_status),
    text_length: cleanText.length,
    word_count: cleanText.split(/\s+/).filter(Boolean).length,
  };
}

export function normalizeAll(raws: unknown): { posts: NormalizedPost[]; skipped: number } {
  if (!Array.isArray(raws)) return { posts: [], skipped: 0 };
  const posts: NormalizedPost[] = [];
  let skipped = 0;
  for (const r of raws) {
    try {
      const n = normalizePost(r as RawPost);
      if (n) posts.push(n);
      else skipped++;
    } catch {
      skipped++;
    }
  }
  return { posts, skipped };
}
