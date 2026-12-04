import { describe, expect, it } from "vitest";
import { analyze, normalizeAll, normalizePost, toCSV } from "../index";
import { DEMO_POSTS } from "../demo-data";
import type { RawPost } from "../types";

describe("normalizePost & normalizeAll", () => {
  it("normalizes a valid Twitter/X post and strips t.co links from length", () => {
    const raw: RawPost = {
      id_str: "12345",
      created_at: "2026-09-01T10:00:00.000Z",
      full_text: "Hello world https://t.co/abc123",
      lang: "en",
      views_count: "1500",
      favorite_count: 42,
      reply_count: 3,
      retweet_count: 5,
      quote_count: 1,
      bookmark_count: 12,
      user: { screen_name: "tester", name: "Test User" },
    };

    const post = normalizePost(raw);
    expect(post).not.toBeNull();
    expect(post?.id).toBe("12345");
    expect(post?.views).toBe(1500);
    expect(post?.likes).toBe(42);
    expect(post?.bookmarks).toBe(12);
    expect(post?.has_bookmark_data).toBe(true);
    expect(post?.account_handle).toBe("tester");
    expect(post?.text_length).toBe("Hello world".length);
    expect(post?.word_count).toBe(2);
    expect(post?.url).toBe("https://x.com/i/status/12345");
  });

  it("skips malformed entries and deduplicates by id_str", () => {
    const { posts, skipped, duplicates } = normalizeAll([
      { id_str: "1", full_text: "First" },
      { id_str: "1", full_text: "Duplicate" },
      { full_text: "Missing id" },
      null,
    ]);

    expect(posts).toHaveLength(1);
    expect(duplicates).toBe(1);
    expect(skipped).toBe(2);
  });

  it("flattens nested arrays from multi-file uploads", () => {
    const { posts } = normalizeAll([
      [{ id_str: "1", full_text: "From file 1" }],
      [{ id_str: "2", full_text: "From file 2" }],
    ]);

    expect(posts).toHaveLength(2);
  });
});

describe("content classification", () => {
  it("detects list format and tactical advice hook", () => {
    const post = normalizePost({
      id_str: "list-1",
      full_text: "How to improve onboarding:\n1. Show value fast\n2. Cut friction",
    });

    expect(post?.formatType).toBe("List");
    expect(post?.hookType).toBe("List");
  });

  it("detects question format for short questions", () => {
    const post = normalizePost({
      id_str: "q-1",
      full_text: "What is your favorite local-first tool?",
    });

    expect(post?.formatType).toBe("Question");
    expect(post?.hookType).toBe("Question");
  });

  it("detects quote posts and media posts", () => {
    const quote = normalizePost({
      id_str: "qt-1",
      full_text: "Great point!",
      is_quote_status: true,
    });
    expect(quote?.formatType).toBe("Quote post");

    const media = normalizePost({
      id_str: "img-1",
      full_text: "Architecture diagram",
      extended_entities: {
        media: [{ type: "photo", media_url_https: "https://example.com/a.png" }],
      },
    });
    expect(media?.has_media).toBe(true);
    expect(media?.media_count).toBe(1);
    expect(media?.formatType).toBe("Image post");
  });
});

describe("analyze & multi-signal scoring", () => {
  it("scores the demo dataset cleanly in global and per-account scopes", () => {
    const globalRes = analyze(DEMO_POSTS, { scope: "global" });
    expect(globalRes.skipped).toBe(0);
    expect(globalRes.duplicates).toBe(0);
    expect(globalRes.result.posts).toHaveLength(DEMO_POSTS.length);
    expect(globalRes.result.summary.detected_accounts).toHaveLength(2);
    expect(globalRes.result.summary.bookmark_reliable).toBe(true);

    for (const p of globalRes.result.posts) {
      expect(p.overall_score).toBeGreaterThanOrEqual(0);
      expect(p.overall_score).toBeLessThanOrEqual(100);
      expect(p.quality_score).toBeGreaterThanOrEqual(0);
      expect(p.quality_score).toBeLessThanOrEqual(100);
      expect(p.virality_score).toBeGreaterThanOrEqual(0);
      expect(p.virality_score).toBeLessThanOrEqual(100);
      expect(p.reuse_recommendation).toBeTruthy();
    }

    const perAccountRes = analyze(DEMO_POSTS, { scope: "per_account" });
    expect(perAccountRes.result.posts).toHaveLength(DEMO_POSTS.length);
    expect(perAccountRes.result.summary.detected_accounts.map((a) => a.handle)).toEqual(
      expect.arrayContaining(["alex_builds", "maya_ships"]),
    );
  });

  it("ranks high-utility posts above low-engagement posts on idea_quality_score", () => {
    const { result } = analyze(DEMO_POSTS, { scope: "global" });
    const byId = new Map(result.posts.map((p) => [p.id, p]));
    const frameworkPost = byId.get("1900000000000000006")!;
    const casualPost = byId.get("1900000000000000011")!;

    expect(frameworkPost.idea_quality_score).toBeGreaterThan(casualPost.idea_quality_score);
    expect(frameworkPost.quality_score).toBeGreaterThan(casualPost.quality_score);
  });

  it("gracefully disables bookmark weight when bookmark data is missing", () => {
    const noBookmarks: RawPost[] = DEMO_POSTS.slice(0, 6).map((p) => ({
      ...p,
      bookmark_count: undefined,
    }));

    const { result } = analyze(noBookmarks, { scope: "global" });
    expect(result.summary.bookmark_reliable).toBe(false);
    expect(result.posts[0].quality_score).toBeGreaterThanOrEqual(0);
  });
});

describe("toCSV export", () => {
  it("escapes quotes, commas, and newlines properly", () => {
    const csv = toCSV([{ text: 'Hello, "world"\nline 2', views: 100 }], ["text", "views"]);
    expect(csv).toBe('text,views\n"Hello, ""world""\nline 2",100');
  });
});
