# Daygem

A daily games and challenge platform. Stage 1: foundation.

## Run it

```bash
npm install
npm run dev          # http://localhost:3000
npm test             # unit tests (game logic, scoring, daily schedule)
npm run build && npx playwright install chrome && npm run test:e2e   # real-browser tests, desktop + mobile
```

## Deploy

Live at https://daygem.vercel.app. The site deploys to Vercel straight from `main` (`vercel.json`); every PR gets a preview link. Step-by-step guide (Swedish): [docs/vercel-lansering.md](docs/vercel-lansering.md). Set `NEXT_PUBLIC_SITE_URL` in production once the domain is connected; until then `robots.txt` blocks indexing. CI (`.github/workflows/ci.yml`) typechecks, unit-tests, builds and runs the browser tests on every PR.

## Layout

- `src/design/` tokens and global styles. All colours, sizes and timings live in `tokens.css`.
- `src/components/ui/` design-system primitives. `layout/` the site shell. `platform/` daily set, game cards, game runner.
- `src/platform/` pure TypeScript: seeded RNG, daily schedule, results store, sharing, types.
- `src/games/` one folder per game plus `registry.ts`, the only list of games.

## Adding a game

1. Create `src/games/<id>/` with `meta.ts`, `logic.ts` (pure, seeded, scores 0 to 1000), a `"use client"` view taking `GameViewProps`, and `logic.test.ts`.
2. Add it to `CATALOG` in `src/games/registry.ts` with `status: "live"`.
The platform supplies intro, countdown, results, saving and sharing.

## Not yet built (by design)

Accounts, server-side scoring, real leaderboards, leagues and achievements arrive in later stages. See the plan doc.

## Shareable preview

`node preview/build.mjs` bundles the whole site into one `preview/dist/index.html` with hash routes (`#daily`, `#play-headcount-daily`...), for publishing as a claude.ai artifact. It reuses the real components; only `next/link` and `next/navigation` are swapped for small shims.

## Working with GitHub (for future Claude threads)

The code lives in `github.com/Babien123/Daygem`. `main` is the stable version.

- Several threads may work in parallel. Each thread clones the repo, works on its own branch (`claude/<topic>`) and opens a pull request into `main`. Don't push straight to `main`.
- Keep each PR to one task (for example "add 5 geography games"), with tests passing (`npm test`).
- Never commit `node_modules`, `.next`, `preview/dist`, `.env` files or other secrets; `.gitignore` covers them.
- `/mnt/project-files/fivefold/` was the working copy before GitHub. Treat the repo as the source of truth from now on, and sync any work done only in that folder into a PR.
