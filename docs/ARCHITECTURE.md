# Architecture — Meeple Marshal

> Status: v0.1 — 2026-11-28. Every structural change is recorded in `.claude/memory/ADR.md`.

## Overview

```text
browser ──► apps/web (SvelteKit, :5310) ──/api──► apps/api (NestJS, :3310) ──► PostgreSQL (Drizzle)
                                                       │                       or in-memory storage
                                                       ├──► games/ (yml/md/css files, reloaded in dev)
                                                       └──► BoardGameGeek XML API (BGG_API_TOKEN)
packages/shared: types shared by api and web
```

## Domains

Each domain is a separate space: it owns its files, exposes a contract (routes + types in `packages/shared`)
and does not read another domain's internals. Allowed dependencies are listed for each.

### 1. Catalogue & content

- **Role**: load, validate and serve the content of the games described in `games/`: setup, score sheet, aids,
  automas, rules, themes, translations, modules. The `game.yml` data is only read here to be validated
  and copied into the database (missing games at API start-up, everything with `pnpm db:seed`); at runtime it is read from `games` (Library), never from the files.
- **Files**: `games/`, `apps/api/src/games`, `apps/api/src/rules`, `apps/api/src/common/i18n.ts`,
  `apps/web/src/routes/games`, `apps/web/src/lib/i18n`, `scripts/new-game.mjs`.
- **Routes**: `/api/games/:slug/theme.css`, `/rules/search`.
- **Depends on**: nothing (foundation domain).

### 2. Library & users

- **Role**: a player's collection (BGG import + manual selection, expansions), user identity.
- **Files**: `apps/api/src/library`, `apps/api/src/auth` (magic link, sessions, owner resolution),
  `apps/api/src/account` (`/api/me`), `apps/web/src/lib/user.svelte.ts`, `apps/web/src/routes/{login,auth/verify,account}`, `apps/web/src/lib/session.ts`,
  `apps/web/src/routes/import` (BGG game import form),
  `GameActionsMenu.svelte` ("⋮" menu of a game: favourite, My library, end the game in progress; ADR-047),
  `GameBrowser.svelte` (shared list of the game search page `/` — every game: supported, owned, and the other BGG
  games of `games` from `GET /api/bgg/items` — and of My library `/library` — owned games only).
- **Routes**: `GET /api/games` (the supported games), `GET /api/games/:slug` (page of a supported game: `game.yml`
  data from the `games` table + companion content from its folder), `POST /api/games/reload`,
  `POST /api/games/:id/relations` (admins only, ADR-038) (all served by `CatalogController`),
  `/api/auth/link|verify|logout`, `/api/me` (GET, PATCH, DELETE); `/api/library/:username`, `/sync`,
  `/games/:slug`, `/favorites/:id` (ADR-047), where `:username` is a BGG username or `@me` (signed-in account, see ADR-018); `/api/bgg/items` (BGG games the app does not support), `/api/bgg/items/:bggId` (one `games` row, for the
  web page `/games/<bggId>` of games the app does not support; supported games redirect to `/games/<slug>`);
  `POST /api/bgg/imports` + `GET /api/bgg/imports/:id` (admins only; background import of one BGG game into `games`, followed by
  the web page `/import`).
- **Storage**: `games` is the source of the library listing and of the picker: one row per game/expansion shared by
  every user (BGG data + a copy of `game.yml`, which wins), with `games_translations`, `games_tags` → `tags`,
  `games_mechanics` → `mechanics`, `games_relations` (every link between two rows: expansion of a game — game.yml `expansions`, BGG sync of the
  expansion — and sequel / re-edition / standalone — game.yml `relations`, BGG re-edition links; ADR-036, ADR-037); `libraries.manual` holds the games of a library
  (one list: added by hand or by a BGG sync, ADR-052) and their owned expansions, `libraries.favorites` the favourite game ids. `users` (with their `role`: `user` / `admin`, ADR-038), `login_tokens`, `sessions` hold the accounts; library and plays rows are keyed by an owner key
  (BGG username, or `user:<id>` for an account). Every game listing (`GET /api/games`, library, picker, BGG items)
  reads `games` only, and so does every use of the `game.yml` data (game page, player count and expansion checks of
  the setup, score sheet, plays and automa: `LibraryService.catalogGame` + `assertExpansions`, ADR-023); the `games/`
  files are the initial data of the app: the API inserts the games it does not have yet at start-up and on every
  `games/` reload, never updating an existing row (ADR-030); the seed script `apps/api/src/seed.ts` (`pnpm db:seed`)
  overwrites the rows with the files. The files also add the companion content of a listed game (ADR-020). The
  in-memory storage copies the whole catalogue at start-up and on every reload.
- **Depends on**: Catalogue (copy of `game.yml` into the database, slug validation of the manual selection).

### 3. Game preparation

- **Role**: pick a game (filtered random draw) and produce the setup (steps, draws, modules).
- **Files**: `apps/api/src/picker`, `apps/api/src/setup`, `apps/api/src/common/random.ts`,
  `packages/shared/src/pick.ts` (filter rules shared with the web), `PickCriteriaFields.svelte` (criteria panel of the
  game search and library pages), `ExpansionPicker.svelte`, `GameConfigForm.svelte`, `SetupChecklist.svelte`.
- **Routes**: `POST /api/picker`, `GET /api/picker/options/:username`, `POST /api/games/:slug/setup`.
- **Depends on**: Catalogue, Library.

### 4. In-game companion

- **Role**: everything used during a game: timer, turn order, game aids (`play.yml`), live round scores
  (`score.yml` → `rounds`, shown instead of the aids; the totals go to the score sheet of the Scores domain),
  rule search, solo automa, Melodice link.
- **Files**: `apps/api/src/automa`, `PlayerOrder.svelte`, `AutomaPanel.svelte`, `FlipDeckPanel.svelte`, `ReactionPanel.svelte`, `RuleSearch.svelte`,
  `GameInProgress.svelte`, `RoundTracker.svelte`, `apps/web/src/lib/session.ts`, *Play* page `apps/web/src/routes/games/[slug]/play`
  (the game flow: players & choices → setup checklist → game in progress; it also hosts the setup steps of the
  Game preparation domain, the old `/setup` URL redirects to it).
- **Routes**: `GET /api/games/:slug/automa/deck`.
- **Depends on**: Catalogue (automas), Library (game name and expansion check, from the `games` table).

### 5. Scores & stats

- **Role**: score computation (`score.yml`), play recording, history, statistics.
- **Files**: `apps/api/src/scoring`, `apps/api/src/plays`, `apps/web/src/routes/history`,
  `PlayForm.svelte`, `PlayList.svelte`, `GameStatsCard.svelte`.
- **Routes**: `POST /api/games/:slug/score`, `/api/plays/:username` (+ `/stats`, `DELETE /:id`).
  A play can be recorded for a game only known from BGG (a `games` row without `games/` folder, by its game id):
  no expansion, no score sheet; its web page offers a basic game (players, timer, turn order) and its history.
- **Depends on**: Catalogue (score sheet), Library (game names of the history and stats, expansion check, read from
  the `games` table like every listing).

### 6. Popularity

- **Role**: in-app popularity score of the games, from anonymous activity events over rolling windows (last 7 days,
  last 30 days, all time). Weights in `@meeple-marshal/shared` (`POPULARITY_WEIGHTS`): play ×5, library add ×3, page view ×1.
  The BGG rank is not part of the score; the web uses it only to break ties of the popularity sort (ADR-027).
- **Files**: `apps/api/src/popularity`, `apps/api/src/compact-popularity.ts`, `packages/shared/src/popularity.ts`;
  web: the "Popularity" sort of `GameBrowser.svelte`, the page view sent by `routes/games/[slug]/+page.svelte`.
- **Routes**: `GET /api/popularity?period=week|month|all`, `POST /api/games/:id/view`.
- **Tables**: `game_events` (append-only, no owner key), `game_event_totals` (events folded by
  `pnpm db:compact-popularity`: events older than 30 days are summed per game and kind, then deleted).
- **Depends on**: nothing. Library (games newly added by hand or by a BGG sync) and Scores & stats (plays) record
  events into it through `PopularityService.record`, which never throws.

## Cross-cutting (shared by all domains)

- `packages/shared`: types, locales and pure helpers used on both sides (`setup.ts`, `facts.ts`, `rounds.ts`, `automa.ts`) — any change here affects BOTH api and web, so verify everything.
- `apps/api/src/common`: zod validation, i18n, randomness.
- `apps/web/src/lib/api.ts`, `format.ts`, `markdown.ts`.

## Principles

1. Game content is **data**; code is **generic**.
2. Stores sit behind an interface (`*.store.ts`): in-memory and Drizzle implementations are interchangeable.
3. Randomness is injectable / seedable for deterministic tests.
4. No hard-coded UI strings; `en.ts` is the reference.
