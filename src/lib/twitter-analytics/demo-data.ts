import type { RawPost } from "./types";

function makeSvgThumb(title: string, subtitle: string, accent: string): string {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="800" height="450" viewBox="0 0 800 450">
    <rect width="800" height="450" fill="#131924"/>
    <rect x="32" y="32" width="736" height="386" rx="16" fill="#1b2434" stroke="${accent}" stroke-opacity="0.45" stroke-width="2"/>
    <circle cx="84" cy="92" r="14" fill="${accent}"/>
    <text x="114" y="99" font-family="system-ui, -apple-system, sans-serif" font-size="20" font-weight="600" fill="#94a3b8">Tweet Insight Studio · Demo Media</text>
    <text x="68" y="210" font-family="system-ui, -apple-system, sans-serif" font-size="36" font-weight="700" fill="#f8fafc">${title}</text>
    <text x="68" y="264" font-family="system-ui, -apple-system, sans-serif" font-size="22" fill="#cbd5e1">${subtitle}</text>
    <rect x="68" y="320" width="220" height="10" rx="5" fill="${accent}"/>
    <rect x="68" y="346" width="420" height="10" rx="5" fill="#334155"/>
  </svg>`;
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
}

const ALEX = {
  screen_name: "alex_builds",
  name: "Alex Rivera",
  followers_count: 18400,
};

const MAYA = {
  screen_name: "maya_ships",
  name: "Maya Chen",
  followers_count: 12600,
};

/**
 * Synthetic demo dataset spanning 2 accounts and multiple content archetypes
 * (viral hits, high-bookmark frameworks, discussions, media posts, and underexposed gems).
 */
export const DEMO_POSTS: RawPost[] = [
  {
    id_str: "1900000000000000001",
    created_at: "2026-09-02T14:10:00.000Z",
    full_text:
      "1. Measure bookmarks, not just likes.\n2. Separate reach from engagement quality.\n3. Apply Bayesian smoothing so 200-view posts don't dominate your top 10.\n4. Track underexposed gems and rewrite them 30 days later.\n\nHere's the full scoring framework we use internally:",
    lang: "en",
    views_count: 142000,
    favorite_count: 2840,
    reply_count: 134,
    retweet_count: 612,
    quote_count: 89,
    bookmark_count: 1940,
    is_quote_status: false,
    user: ALEX,
  },
  {
    id_str: "1900000000000000002",
    created_at: "2026-09-04T16:30:00.000Z",
    full_text:
      "Hot take: most creators stop shipping good ideas way too early. A post that got 4,000 views with a 4.5% bookmark rate isn't a flop — it's an underexposed gem waiting for a better hook.",
    lang: "en",
    views_count: 11800,
    favorite_count: 420,
    reply_count: 48,
    retweet_count: 96,
    quote_count: 24,
    bookmark_count: 510,
    is_quote_status: false,
    user: ALEX,
  },
  {
    id_str: "1900000000000000003",
    created_at: "2026-09-06T12:15:00.000Z",
    full_text: "What's one engineering habit you used to hate that now saves you hours every week?",
    lang: "en",
    views_count: 98500,
    favorite_count: 910,
    reply_count: 465,
    retweet_count: 74,
    quote_count: 68,
    bookmark_count: 210,
    is_quote_status: false,
    user: ALEX,
  },
  {
    id_str: "1900000000000000004",
    created_at: "2026-09-08T18:05:00.000Z",
    full_text:
      "Announcing our open-source local-first analytics studio. Drop a JSON export, get multi-signal scoring in milliseconds, zero API keys, zero server uploads.",
    lang: "en",
    views_count: 215000,
    favorite_count: 4120,
    reply_count: 248,
    retweet_count: 980,
    quote_count: 165,
    bookmark_count: 1680,
    is_quote_status: false,
    extended_entities: {
      media: [
        {
          type: "photo",
          media_url_https: makeSvgThumb(
            "Local-First Post Scoring",
            "Multi-signal rankings directly in the browser",
            "#38bdf8",
          ),
          original_info: { width: 800, height: 450 },
        },
      ],
    },
    user: ALEX,
  },
  {
    id_str: "1900000000000000005",
    created_at: "2026-09-10T09:40:00.000Z",
    full_text:
      "Stop optimizing for impressions. Impressions reward outrage and novelty. Bookmarks and quote-tweets reward actual utility.",
    lang: "en",
    views_count: 16400,
    favorite_count: 540,
    reply_count: 61,
    retweet_count: 142,
    quote_count: 37,
    bookmark_count: 485,
    is_quote_status: false,
    user: ALEX,
  },
  {
    id_str: "1900000000000000006",
    created_at: "2026-09-12T15:20:00.000Z",
    full_text:
      "How to run a 15-minute weekly content retro:\n1. Export your last 90 days of posts.\n2. Sort by Idea Score, not views.\n3. Pick 2 underexposed gems and rewrite the opening line.\n4. Turn your top bookmarked post into a visual breakdown.",
    lang: "en",
    views_count: 52300,
    favorite_count: 1180,
    reply_count: 72,
    retweet_count: 310,
    quote_count: 42,
    bookmark_count: 1390,
    is_quote_status: false,
    user: ALEX,
  },
  {
    id_str: "1900000000000000007",
    created_at: "2026-09-14T11:00:00.000Z",
    full_text:
      "Warning: raw engagement rate is a trap. A tweet with 300 views and 15 likes looks like 5% ER, while a 50k-view hit at 2.8% ER is 10x harder to earn. Always smooth small samples toward the global prior.",
    lang: "en",
    views_count: 14900,
    favorite_count: 480,
    reply_count: 39,
    retweet_count: 118,
    quote_count: 29,
    bookmark_count: 540,
    is_quote_status: false,
    extended_entities: {
      media: [
        {
          type: "photo",
          media_url_https: makeSvgThumb(
            "Bayesian Rate Smoothing",
            "Preventing low-view outliers from distorting rankings",
            "#34d399",
          ),
          original_info: { width: 800, height: 450 },
        },
      ],
    },
    user: ALEX,
  },
  {
    id_str: "1900000000000000008",
    created_at: "2026-09-16T19:45:00.000Z",
    full_text:
      "I shipped a side project every Friday for 8 weeks. Week 1-5 got almost zero traction. Week 6 hit 180k views because I finally shared the messy before/after architecture diagram.",
    lang: "en",
    views_count: 84200,
    favorite_count: 1920,
    reply_count: 142,
    retweet_count: 285,
    quote_count: 51,
    bookmark_count: 610,
    is_quote_status: false,
    user: ALEX,
  },
  {
    id_str: "1900000000000000009",
    created_at: "2026-09-18T13:10:00.000Z",
    full_text: "Good morning builders. What are you shipping before the weekend?",
    lang: "en",
    views_count: 24100,
    favorite_count: 112,
    reply_count: 89,
    retweet_count: 4,
    quote_count: 2,
    bookmark_count: 6,
    is_quote_status: false,
    user: ALEX,
  },
  {
    id_str: "1900000000000000010",
    created_at: "2026-09-20T17:00:00.000Z",
    full_text:
      "This breakdown of client-side DuckDB vs plain JS arrays for 10k-row dashboards is spot on. For anything under 50k rows, plain typed arrays beat WASM startup time every single time.",
    lang: "en",
    views_count: 41600,
    favorite_count: 780,
    reply_count: 64,
    retweet_count: 124,
    quote_count: 46,
    bookmark_count: 412,
    is_quote_status: true,
    user: ALEX,
  },
  {
    id_str: "1900000000000000011",
    created_at: "2026-09-22T10:30:00.000Z",
    full_text: "Coffee + clean git history + zero ESLint errors is an underrated Monday combo.",
    lang: "en",
    views_count: 19200,
    favorite_count: 195,
    reply_count: 14,
    retweet_count: 9,
    quote_count: 2,
    bookmark_count: 8,
    is_quote_status: false,
    user: ALEX,
  },
  {
    id_str: "1900000000000000012",
    created_at: "2026-09-24T14:50:00.000Z",
    full_text:
      "Pro-tip: when you build a public tool, include a one-click demo dataset. Nobody wants to hunt down a CSV or JSON file just to see if your UI is worth trying.",
    lang: "en",
    views_count: 13400,
    favorite_count: 465,
    reply_count: 41,
    retweet_count: 112,
    quote_count: 26,
    bookmark_count: 490,
    is_quote_status: false,
    user: ALEX,
  },
  {
    id_str: "1900000000000000013",
    created_at: "2026-09-26T16:15:00.000Z",
    full_text:
      "Unpopular opinion: most B2B landing pages should replace their hero illustration with an interactive sandbox. Let visitors feel the product in 10 seconds.",
    lang: "en",
    views_count: 112000,
    favorite_count: 2150,
    reply_count: 318,
    retweet_count: 390,
    quote_count: 114,
    bookmark_count: 840,
    is_quote_status: false,
    user: ALEX,
  },
  {
    id_str: "1900000000000000014",
    created_at: "2026-09-28T11:25:00.000Z",
    full_text:
      "Quick update: pushed v0.2 with per-account percentile normalization so comparing a 5k-follower account against a 500k-follower account actually makes sense.",
    lang: "en",
    views_count: 28900,
    favorite_count: 410,
    reply_count: 28,
    retweet_count: 54,
    quote_count: 11,
    bookmark_count: 185,
    is_quote_status: false,
    extended_entities: {
      media: [
        {
          type: "photo",
          media_url_https: makeSvgThumb(
            "Per-Account Normalization",
            "Fair cross-account benchmarking with percentile ranks",
            "#f59e0b",
          ),
          original_info: { width: 800, height: 450 },
        },
      ],
    },
    user: ALEX,
  },
  {
    id_str: "1900000000000000015",
    created_at: "2026-09-03T13:00:00.000Z",
    full_text:
      "We analyzed 1,200 SaaS onboarding flows. The #1 drop-off isn't pricing — it's asking for a credit card or file upload before showing a single aha moment.",
    lang: "en",
    views_count: 168000,
    favorite_count: 3420,
    reply_count: 196,
    retweet_count: 840,
    quote_count: 142,
    bookmark_count: 2310,
    is_quote_status: false,
    extended_entities: {
      media: [
        {
          type: "photo",
          media_url_https: makeSvgThumb(
            "Onboarding Drop-Off Study",
            "1,200 SaaS funnels analyzed by first-value latency",
            "#a855f7",
          ),
          original_info: { width: 800, height: 450 },
        },
      ],
    },
    user: MAYA,
  },
  {
    id_str: "1900000000000000016",
    created_at: "2026-09-05T15:40:00.000Z",
    full_text:
      "1. Write the README before you write the marketing copy.\n2. Put a real screenshot above the fold.\n3. Add 15 fast unit tests and green CI.\n4. Ship a v0.1.0 release with a changelog.\n\nThat's 80% of making an open-source repo feel trustworthy.",
    lang: "en",
    views_count: 36400,
    favorite_count: 1090,
    reply_count: 68,
    retweet_count: 295,
    quote_count: 44,
    bookmark_count: 1420,
    is_quote_status: false,
    user: MAYA,
  },
  {
    id_str: "1900000000000000017",
    created_at: "2026-09-07T10:15:00.000Z",
    full_text:
      "Don't sleep on small-audience niche posts. This checklist only reached 8k people, yet 340 of them bookmarked it for later.",
    lang: "en",
    views_count: 8200,
    favorite_count: 310,
    reply_count: 32,
    retweet_count: 78,
    quote_count: 19,
    bookmark_count: 340,
    is_quote_status: false,
    user: MAYA,
  },
  {
    id_str: "1900000000000000018",
    created_at: "2026-09-09T17:30:00.000Z",
    full_text:
      "Should indie devs build in public from day 1, or wait until there's a working prototype? Curious where everyone lands on this.",
    lang: "en",
    views_count: 62000,
    favorite_count: 540,
    reply_count: 382,
    retweet_count: 42,
    quote_count: 55,
    bookmark_count: 120,
    is_quote_status: false,
    user: MAYA,
  },
  {
    id_str: "1900000000000000019",
    created_at: "2026-09-11T14:00:00.000Z",
    full_text:
      "I realized our best design decisions came from deleting features, not adding them. Removing 40 unused components cut our bundle and cognitive load in half.",
    lang: "en",
    views_count: 48500,
    favorite_count: 1240,
    reply_count: 95,
    retweet_count: 210,
    quote_count: 38,
    bookmark_count: 430,
    is_quote_status: false,
    user: MAYA,
  },
  {
    id_str: "1900000000000000020",
    created_at: "2026-09-13T09:10:00.000Z",
    full_text:
      "Agree 100% — tabular numerals (`font-variant-numeric: tabular-nums`) are the fastest 1-line CSS upgrade for any analytics table.",
    lang: "en",
    views_count: 15200,
    favorite_count: 495,
    reply_count: 29,
    retweet_count: 88,
    quote_count: 21,
    bookmark_count: 410,
    is_quote_status: true,
    user: MAYA,
  },
  {
    id_str: "1900000000000000021",
    created_at: "2026-09-15T18:20:00.000Z",
    full_text:
      "How to design dark mode that doesn't feel muddy: use subtle blue-slate chroma in OKLCH instead of pure #000, keep borders low-contrast, and reserve cyan/amber for data signals.",
    lang: "en",
    views_count: 29800,
    favorite_count: 920,
    reply_count: 54,
    retweet_count: 215,
    quote_count: 33,
    bookmark_count: 1120,
    is_quote_status: false,
    extended_entities: {
      media: [
        {
          type: "photo",
          media_url_https: makeSvgThumb(
            "OKLCH Dark Palette",
            "High-contrast editorial slate with calibrated data accents",
            "#38bdf8",
          ),
          original_info: { width: 800, height: 450 },
        },
      ],
    },
    user: MAYA,
  },
  {
    id_str: "1900000000000000022",
    created_at: "2026-09-17T12:45:00.000Z",
    full_text: "Deploying on a Friday afternoon because the test suite is green.",
    lang: "en",
    views_count: 22400,
    favorite_count: 260,
    reply_count: 31,
    retweet_count: 12,
    quote_count: 4,
    bookmark_count: 9,
    is_quote_status: false,
    user: MAYA,
  },
  {
    id_str: "1900000000000000023",
    created_at: "2026-09-19T16:05:00.000Z",
    full_text:
      "Never judge a post by likes alone. Here's why:\n- Likes = passive nod (1x)\n- Replies = conversation (3x)\n- Retweets = endorsement (4x)\n- Quotes = commentary (5x)\n- Bookmarks = future utility (6x)",
    lang: "en",
    views_count: 94000,
    favorite_count: 2210,
    reply_count: 158,
    retweet_count: 590,
    quote_count: 96,
    bookmark_count: 1850,
    is_quote_status: false,
    user: MAYA,
  },
  {
    id_str: "1900000000000000024",
    created_at: "2026-09-21T11:50:00.000Z",
    full_text:
      "Tiny detail: showing why a score is 87/100 (exact percentile breakdown per signal) turns a black-box number into something users actually trust.",
    lang: "en",
    views_count: 10900,
    favorite_count: 375,
    reply_count: 34,
    retweet_count: 86,
    quote_count: 18,
    bookmark_count: 405,
    is_quote_status: false,
    user: MAYA,
  },
];
