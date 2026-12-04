# Contributing to Tweet Insight Studio

Thanks for your interest in contributing to Tweet Insight Studio!

## Local Development

1. Fork the repository and clone your fork:
   ```bash
   git clone https://github.com/<your-username>/tweet-insight-studio.git
   cd tweet-insight-studio
   ```
2. Install dependencies:
   ```bash
   npm install
   ```
3. Start the dev server:
   ```bash
   npm run dev
   ```

## Before Opening a Pull Request

Please make sure all checks pass locally:

```bash
npm run typecheck
npm run lint
npm run test
npm run build
```

You can auto-format your changes with:

```bash
npm run format
```

## Guidelines

- Keep analytics logic pure and framework-agnostic inside `src/lib/twitter-analytics/`.
- Add unit tests in `src/lib/twitter-analytics/__tests__/` for any new parser, scoring rule, or classification heuristic.
- Keep pull requests focused on a single feature or fix, with a clear description of what changed and why.
