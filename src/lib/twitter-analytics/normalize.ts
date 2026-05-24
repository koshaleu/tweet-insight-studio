import { classifyContent } from "./classify-content";
import type { ContentClassification, MediaItem, NormalizedPost, RawPost } from "./types";

interface RawMedia {
  type?: string;
  media_url_https?: string;
  media_url?: string;
  original_info?: { width?: number; height?: number };
  sizes?: unknown;
  video_info?: {
    variants?: { content_type?: string; bitrate?: number; url?: string }[];
  };
}

function mapMediaItem(raw: unknown): MediaItem | null {
  if (!raw || typeof raw !== "object") return null;
  const m = raw as RawMedia;
  const thumb = m.media_url_https || m.media_url;
  if (!thumb) return null;
  let type: MediaItem["type"] = "photo";
  if (m.type === "video") type = "video";
  else if (m.type === "animated_gif") type = "gif";
  let display_url = thumb;
  if ((type === "video" || type === "gif") && m.video_info?.variants) {
    const mp4s = m.video_info.variants.filter(
      (v) => v.content_type === "video/mp4" && typeof v.url === "string",
    );
    mp4s.sort((a, b) => (b.bitrate ?? 0) - (a.bitrate ?? 0));
    if (mp4s[0]?.url) display_url = mp4s[0].url;
  }
  return {
    type,
    thumb_url: thumb,
    display_url,
    width: m.original_info?.width,
    height: m.original_info?.height,
  };
}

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
  return { iso: d.toISOString(), date: d.toISOString().slice(0, 10), ts: d.getTime() };
}

function detectAccount(raw: RawPost): { handle: string; name: string } {
  const u = raw.user;
  if (!u) return { handle: "", name: "" };
  const handle =
    u.core?.screen_name ?? u.screen_name ?? "";
  const name = u.core?.name ?? u.name ?? "";
  return { handle: handle ? String(handle) : "", name: name ? String(name) : "" };
}

export function normalizePost(
  raw: RawPost,
): (NormalizedPost & ContentClassification) | null {
  const id = raw.id_str ? String(raw.id_str) : "";
  if (!id) return null;

  const fullText = typeof raw.full_text === "string" ? raw.full_text : "";
  const cleanText = stripTcoLinks(fullText);

  const extMedia = (raw.extended_entities as { media?: unknown[] } | null)?.media;
  const entMedia = (raw.entities as { media?: unknown[] } | null)?.media;
  const rawMedia = Array.isArray(extMedia) ? extMedia : Array.isArray(entMedia) ? entMedia : [];
  const media = rawMedia.map(mapMediaItem).filter((m): m is NonNullable<typeof m> => m !== null);
  const media_count = media.length;
  const has_media = media_count > 0;

  const { iso, date, ts } = safeDate(raw.created_at);
  const { handle, name } = detectAccount(raw);

  const has_bookmark_data =
    raw.bookmark_count !== undefined &&
    raw.bookmark_count !== null &&
    Number.isFinite(Number(raw.bookmark_count));

  const base: NormalizedPost = {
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
    media,
    is_quote_status: Boolean(raw.is_quote_status),
    text_length: cleanText.length,
    word_count: cleanText.split(/\s+/).filter(Boolean).length,
    has_bookmark_data,
    account_handle: handle,
    account_name: name,
  };

  const cls = classifyContent(base);
  return { ...base, ...cls };
}

export interface NormalizeOutput {
  posts: (NormalizedPost & ContentClassification)[];
  skipped: number;
  duplicates: number;
}

/** Accepts a JSON array, or an array of arrays (multiple files merged). */
export function normalizeAll(raws: unknown): NormalizeOutput {
  const flat: unknown[] = [];
  if (Array.isArray(raws)) {
    for (const item of raws) {
      if (Array.isArray(item)) flat.push(...item);
      else flat.push(item);
    }
  }
  const seen = new Set<string>();
  const posts: (NormalizedPost & ContentClassification)[] = [];
  let skipped = 0;
  let duplicates = 0;
  for (const r of flat) {
    try {
      const n = normalizePost(r as RawPost);
      if (!n) {
        skipped++;
        continue;
      }
      if (seen.has(n.id)) {
        duplicates++;
        continue;
      }
      seen.add(n.id);
      posts.push(n);
    } catch {
      skipped++;
    }
  }
  return { posts, skipped, duplicates };
}
