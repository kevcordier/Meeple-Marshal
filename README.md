# Ultimate Boardgame Companion

A companion app for board games: library synced with BoardGameGeek, random game picker, searchable rules, step-by-step
setup, in-game companion (timer, turn order, game aids, rule search, automa), score sheet, play history with stats, solo automa and Melodice mood playlist link.
Interface and content in English (default), French, German and Spanish.

Source code: <https://github.com/kevcordier/Ultimate-Boardgame-Companion>

pnpm monorepo:

```
apps/api        NestJS 12 API (ESM, Vitest)
apps/web        SvelteKit 3 / Svelte 5 front end (adapter-node)
packages/shared Shared TypeScript types (@ubc/shared)
games/          One folder per game: yml + markdown + css (see games/README.md)
scripts/        Tooling (game scaffolding)
```

## Getting started

```sh
corepack enable          # or: npm i -g pnpm
pnpm install
cp .env.example .env     # empty DATABASE_URL = in-memory storage
pnpm db:up && pnpm db:push   # optional: PostgreSQL via Docker + table creation
pnpm db:seed                 # optional: overwrite the database rows with games/ (missing games are added at API start-up)
pnpm dev                 # API on :3310, front end on :5310 (proxies /api)
```

For BGG sync, set `BGG_API_TOKEN` (the BGG XML API now requires an application token).

## Adding a game

```sh
pnpm new-game azul-2017 "Azul"
```

Then fill in `games/azul/`: `game.yml` (including `bggId` to link it with the BGG collection), `setup.yml`, `score.yml`,
`automa.yml` for solo mode, `play.yml` for in-game aids, `rules/*.md`, `theme.css`, and optional translations `i18n/<lang>.yml` +
`rules/<lang>/` (see `games/README.md`). Game files are written in English with English ids. In dev, the API reloads
the folder on every change. Games are listed from the database only: a new folder is added to it at start-up or on reload;
an existing row is never updated by the API, run `pnpm db:seed` to overwrite it with an edited folder.

## Languages

- **Interface**: dictionaries in `apps/web/src/lib/i18n/` (`en.ts` is the reference; TypeScript checks that
  `fr.ts`, `de.ts`, `es.ts` have the same keys). Language picked with the selector (`ubc-locale` cookie), otherwise
  the browser's, otherwise English.
- **API**: every route accepts `?lang=en|fr|de|es` or the `Accept-Language` header; game texts, rule search and error
  messages follow that language. Languages are defined in `packages/shared/src/locales.ts`.

## API

| Method | Route | Purpose |
| --- | --- | --- |
| GET | `/api/games` | Supported games, read from the database only (`games`, filled from `games/` at start-up); the files add the features |
| GET | `/api/games/:slug` | Game page: `game.yml` data from the database (404 without database row), related games (`relations`), setup, score, rules from the files |
| POST | `/api/games/:id/relations` | Admins only: `{ relatedId, type, reverse }` relates the game `:id` (any game id) to another one, replacing their relation; returns its `relations` (401 / 403 / 404 / 409 when linked as expansion) |
| GET | `/api/games/:slug/theme.css` | Game theme |
| GET | `/api/games/:slug/rules/search?q=` | Rule search (accent-insensitive, typo-tolerant) |
| POST | `/api/games/:slug/setup` | `{ players, expansions, seed? }` → steps + draws |
| POST | `/api/games/:slug/score` | `{ players: [{ name, values }], expansions }` → totals, ranking |
| GET | `/api/games/:slug/automa/deck?expansions=&module=&players=` | Shuffled automa deck (or the `flipDeck` definition); `module`: the automa a scenario module brings; `players` (default 1): cards are kept by their `when` |
| GET | `/api/library/:username` | Library (BGG + manual selection), read from the database only (`games`) |
| POST | `/api/library/:username/sync` | Import the BGG collection, with the full BGG data of every game and expansion |
| PUT | `/api/library/:username/games/:slug` | `{ owned, expansions? }` |
| GET | `/api/bgg/items` | Every BGG game of `games` the app does not support (imported or synced), best rank first |
| GET | `/api/bgg/items/:bggId` | A game or expansion of `games` (supported by the app or not), with its full BGG data (`bgg`: description, credits, categories, families, ratings…) and its related games (`relations`); 404 when unknown |
| POST | `/api/bgg/imports` | Admins only: start importing a BGG game into `games` (`{ bggId }`, 202 + job; 401 / 403) |
| GET | `/api/bgg/imports/:id` | Admins only: import status (step, status, error or imported item) |
| POST | `/api/picker` | `{ username, players?, minTime?, maxTime?, minWeight?, maxWeight? (light\|medium\|hard), tag?, mechanicId?, count? }` → randomly picked games (absent criterion = no filter) |
| GET | `/api/picker/options/:username` | Tags and mechanics of the library's games (advanced picker filters) |
| GET | `/api/plays/:username?game=&limit=` | Play history, most recent first |
| POST | `/api/plays/:username` | `{ slug, playedAt?, durationMinutes?, expansions?, players: [{ name, values? \| score?, winner? }], notes? }` → saved play (points computed from `score.yml` when `values` are given) |
| DELETE | `/api/plays/:username/:id` | Delete a play |
| GET | `/api/plays/:username/stats?game=` | Per-game stats: plays, play time, high score, wins/best/average per player |
| GET | `/api/popularity?period=week\|month\|all` | Popularity scores (play ×5, library add ×3, page view ×1) over the last 7 days, 30 days or all time; games with at least one event, highest first |
| POST | `/api/popularity/:id/view` | Counts an opening of the page of game `:id` (204) |
| POST | `/api/games/reload` | Reload `games/` (companion content); inserts the new games into the database; returns the supported games. Changes to an existing game's `game.yml` need `pnpm db:seed` |
| POST | `/api/auth/link` | `{ email, next? }` → emails a single-use sign-in link (always 204; logged when `SMTP_URL` is unset) |
| POST | `/api/auth/verify` | `{ token }` → account, sets the httpOnly `ubc_session` cookie (account created on first sign-in) |
| POST | `/api/auth/logout` | Closes the session |
| GET | `/api/me` | Signed-in account (401 otherwise), with its `role` (`user` / `admin`) |
| PATCH | `/api/me` | `{ bggUsername?, locale?, pickCriteria? }` (`null` clears); linking a BGG username moves its anonymous library and plays into the account |
| DELETE | `/api/me` | Deletes the account, its library and its plays |

`:username` (and the picker `username`) is a BGG username (anonymous data) or `@me` (the signed-in account). A BGG
username linked to an account answers 403 to anyone but that account.

## Commands

```sh
pnpm build   # shared, api, web
pnpm test    # API unit tests
pnpm --filter api test:e2e
pnpm check   # svelte-check
pnpm db:compact-popularity   # with PostgreSQL: fold popularity events older than 30 days into totals
                             # (scores unchanged; run periodically, e.g. a daily cron; --keep-days N, N >= 30)
```

## Next steps

- api/web Dockerfiles for hosting
