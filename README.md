# Tweet Insight Studio

[![CI](https://github.com/koshaleu/tweet-insight-studio/actions/workflows/ci.yml/badge.svg)](https://github.com/koshaleu/tweet-insight-studio/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](LICENSE)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.8-3178C6.svg)](https://www.typescriptlang.org/)

**Privacy-first, local-first analytics studio for Twitter/X post exports.**
Drop one or more JSON exports (or click **Try Demo Dataset**) to score and rank posts across **Quality**, **Utility (Ideas)**, **Virality**, **Conversation**, and **Underexposed Gems** — computed entirely in your browser with zero API keys and zero server storage.

---

## Why Tweet Insight Studio?

Native Twitter/X analytics over-indexes on raw impressions and likes, while most third-party analytics tools require paid subscriptions, API tokens, and uploading your data to remote servers.

Tweet Insight Studio separates **Popularity ≠ Quality ≠ Utility ≠ Virality**:

- **Local-first & private:** All normalization, Bayesian smoothing, percentile ranking, and CSV/JSON exports run client-side in your browser.
- **Multi-account benchmarking:** Upload multiple JSON files at once and toggle between **Per-account** and **Global** percentile scopes.
- **Actionable reuse signals:** Automatically surfaces _Underexposed Gems_ (high engagement quality, disproportionately low reach) with concrete reuse recommendations.
- **One-click Demo Mode:** Explore the full dashboard immediately with the built-in 24-post multi-account sample dataset.

---

## Features

- **Overview:** KPI summary, score distributions, top-performing archetypes, and reliability diagnostics.
- **Rankings:** Dedicated leaderboards for _Best Overall_, _Highest Quality_, _Best Ideas_, _Most Viral_, _Most Discussed_, _Most Saved_, and _Underexposed Gems_.
- **Post Explorer:** Filterable, sortable table with full per-signal score breakdowns explaining _why_ a post received its score.
- **Patterns:** Visual breakdowns by format (list, question, quote, image, long/short text), hook type, and content job.
- **Media View:** Dedicated grid and detail inspector comparing media vs. non-media performance.
- **Diagnostics:** Data quality checks, bookmark coverage detection, and statistical reliability flags.
- **Batch Export:** Export scored datasets (`posts_scored.csv`, `posts_scored.json`, `summary.json`, and top-50 segment CSVs) in one click.

---

## Scoring Methodology

Every post is evaluated using weighted engagement signals and **Bayesian rate smoothing** (shrinking low-view outliers toward the global prior so a 200-view post does not distort the top 10):

| Signal    | Weight                    | What it captures                   |
| --------- | ------------------------- | ---------------------------------- |
| Likes     | `1×`                      | Passive positive signal            |
| Replies   | `3×`                      | Active conversation / debate       |
| Retweets  | `4×`                      | Public amplification               |
| Quotes    | `5×`                      | Amplification + commentary         |
| Bookmarks | `6×`                      | Perceived future utility           |
| Reach     | `log1p(views)` percentile | Scale without extreme outlier skew |

When bookmark data is incomplete or unavailable in an export, the engine automatically detects low bookmark coverage and redistributes weights cleanly without breaking scores.

---

## Quick Start

### Prerequisites

- Node.js 20+ (22 LTS recommended)
- npm 10+

### Run locally

```bash
git clone https://github.com/koshaleu/tweet-insight-studio.git
cd tweet-insight-studio
npm install
npm run dev
```

Open the local URL shown in your terminal and click **Try Demo Dataset** to explore immediately, or drag and drop your own Twitter/X JSON export.

### Scripts

| Command             | Description                                |
| ------------------- | ------------------------------------------ |
| `npm run dev`       | Start the Vite + TanStack Start dev server |
| `npm run build`     | Build client, SSR, and Node server bundles |
| `npm run preview`   | Preview the production build locally       |
| `npm run test`      | Run unit tests with Vitest                 |
| `npm run typecheck` | Run TypeScript (`tsc --noEmit`)            |
| `npm run lint`      | Run ESLint                                 |
| `npm run format`    | Format codebase with Prettier              |

---

## Project Structure

```text
src/
├── components/
│   ├── dashboard/          # Overview, Rankings, Explorer, Patterns, Media, Diagnostics, Library
│   └── theme-provider.tsx  # Dark / high-contrast light theme toggle
├── lib/
│   ├── library/            # Optional remote library client & caching
│   └── twitter-analytics/  # Core local-first scoring, normalization, classification & CSV export
└── routes/                 # TanStack Router routes
```

---

## Roadmap

- [ ] Additional export parsers (official X data archive `tweets.js`, CSV, Apify presets)
- [ ] Time-series trend charts (posting cadence, rolling median ER, day/hour heatmap)
- [ ] Optional BYOK (Bring Your Own Key) LLM workflows:
  - Semantic topic clustering & audience intent labeling
  - Hook critique and rewrite suggestions for _Underexposed Gems_
  - Automated weekly content retrospective summaries
- [ ] Saved filter presets and shareable static HTML reports

---

## Contributing

Contributions, bug reports, and feature ideas are welcome! Please see [CONTRIBUTING.md](CONTRIBUTING.md) for development guidelines.

## License

Released under the [MIT License](LICENSE).
