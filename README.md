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
2. Add its view and cover as two `lazyPart(...)` lines in `src/games/parts.ts`, then import those names in `src/games/registry.ts` and add the entry to `ENTRIES` with `status: "live"`.
   Never import a game's view or cover straight into `registry.ts` (or anything a page imports): that ships every game on every page. `parts.ts` is a client boundary that keeps each game in its own download.
3. Covers should not import the game's full data. Geography covers read small pre-built subsets (`node scripts/build-cover-geo.mjs`).
   Covers are pre-rendered to `public/covers/<id>.svg` before every build and dev start (`scripts/build-covers.mjs`) and shown as images, so they ship no JavaScript. A cover must be a pure drawing with a single `<svg>` root and fixed colours (no hooks, no `currentColor`; `var(--cat-*)` tokens are resolved). The script fails the build otherwise.
4. Give it a search title and description in `src/games/search-text.ts` (what Google shows). `search-text.test.ts` fails until every live game has its own.
5. Give it its two colours in `src/components/play/palette.ts` and build its board from the shared pieces in `src/games/kit`: [docs/play-view.md](docs/play-view.md).

The platform supplies intro, countdown, results, saving and sharing.

## Server (stage 1)

The site works with or without a database. Without `DATABASE_URL` everything is local, as before.
With it, every player gets a guest account (Better Auth, anonymous plugin) and daily attempts are
recorded on the server: `POST /api/attempts` when Play is pressed, `POST /api/attempts/:id/finish`
at the end. The server allows one attempt per game and day, checks the puzzle is "today" in the
player's time zone, and flags implausible runs (too fast, clock mismatch, absurd score). Local
history is uploaded once as `imported` (shown, never ranked).

- Schema: `src/server/db/schema.ts`. After changing it: `npm run db:generate` (writes `drizzle/`).
- Migrations run before every Vercel build (`npm run db:migrate`, a no-op without a database).
- Env: `DATABASE_URL`, `BETTER_AUTH_SECRET` (32+ random characters). `NEXT_PUBLIC_SERVER_SYNC` is set automatically at build time when `DATABASE_URL` exists.
- Server tests against a real Postgres: `TEST_DATABASE_URL=postgres://… npm run db:migrate && npx vitest run src/server` (skipped when unset). `tests/e2e/server-sync.spec.ts` skips unless the server has a database.

## Visitor counting

`src/instrumentation-client.ts` sends every page view to `POST /api/visit`, and `server-sync.ts` adds game starts and finishes, so pages and layouts need no tracking code. No cookies, no stored addresses (`src/server/visits.ts` explains how). Read it at `/admin/visitors`. New pages show up by themselves; give them a readable name in `PLACES` there.

## Accessibility checklist

- Text colours come from tokens; `--text-3` is the lightest grey that passes WCAG AA (4.5:1). Don't go dimmer for text.
- Every control is a `<button>` or link; aria-label only on elements with a role (use `role="img"` for pip rows like lives).
- Modal dialogs use `useFocusTrap` (`src/components/ui/useFocusTrap.ts`) and close on Escape.

## Not yet built (by design)

Saved accounts (email link, Google), real leaderboards, real leagues and server-side achievements arrive in later stages. See the plan doc.

## Shareable preview

`node preview/build.mjs` bundles the whole site into one `preview/dist/index.html` with hash routes (`#daily`, `#play-headcount-daily`...), for publishing as a claude.ai artifact. It reuses the real components; only `next/link` and `next/navigation` are swapped for small shims.

## Working with GitHub (for future Claude threads)

The code lives in `github.com/Babien123/Daygem`. `main` is the stable version.

- Several threads may work in parallel. Each thread clones the repo, works on its own branch (`claude/<topic>`) and opens a pull request into `main`. Don't push straight to `main`.
- Keep each PR to one task (for example "add 5 geography games"), with tests passing (`npm test`).
- Never commit `node_modules`, `.next`, `preview/dist`, `.env` files or other secrets; `.gitignore` covers them.
- `/mnt/project-files/fivefold/` was the working copy before GitHub. Treat the repo as the source of truth from now on, and sync any work done only in that folder into a PR.
