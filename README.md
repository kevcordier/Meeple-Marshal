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
pnpm dev                 # API on :3000, front end on :5173 (proxies /api)
```

For BGG sync, set `BGG_API_TOKEN` (the BGG XML API now requires an application token).

## Adding a game

```sh
pnpm new-game azul-2017 "Azul"
```

Then fill in `games/azul/`: `game.yml` (including `bggId` to link it with the BGG collection), `setup.yml`, `score.yml`,
`automa.yml` for solo mode, `play.yml` for in-game aids, `rules/*.md`, `theme.css`, an optional `cover.webp` (box art, ≤ 1 MB, credited with `coverCredit`), and optional translations `i18n/<lang>.yml` +
`rules/<lang>/` (see `games/README.md`). Game files are written in English with English ids. In dev, the API reloads
the folder on every change.

## Languages

- **Interface**: dictionaries in `apps/web/src/lib/i18n/` (`en.ts` is the reference; TypeScript checks that
  `fr.ts`, `de.ts`, `es.ts` have the same keys). Language picked with the selector (`ubc-locale` cookie), otherwise
  the browser's, otherwise English.
- **API**: every route accepts `?lang=en|fr|de|es` or the `Accept-Language` header; game texts, rule search and error
  messages follow that language. Languages are defined in `packages/shared/src/locales.ts`.

## API

| Method | Route | Purpose |
| --- | --- | --- |
| GET | `/api/games` | Catalogue |
| GET | `/api/games/:slug` | Details, setup, score, rules |
| GET | `/api/games/:slug/theme.css` | Game theme |
| GET | `/api/games/:slug/cover` | Game cover image (`cover.webp\|jpg\|png`), 404 if none |
| GET | `/api/games/:slug/rules/search?q=` | Rule search (accent-insensitive, typo-tolerant) |
| POST | `/api/games/:slug/setup` | `{ players, expansions, seed? }` → steps + draws |
| POST | `/api/games/:slug/score` | `{ players: [{ name, values }], expansions }` → totals, ranking |
| GET | `/api/games/:slug/automa/deck?expansions=&module=` | Shuffled automa deck (or the `flipDeck` definition); `module`: the automa a scenario module brings |
| GET | `/api/library/:username` | Library (BGG + manual selection) |
| POST | `/api/library/:username/sync` | Import the BGG collection |
| PUT | `/api/library/:username/games/:slug` | `{ owned, expansions? }` |
| POST | `/api/picker` | `{ username, players, maxDuration?, count? }` → randomly picked games |
| GET | `/api/plays/:username?game=&limit=` | Play history, most recent first |
| POST | `/api/plays/:username` | `{ slug, playedAt?, durationMinutes?, expansions?, players: [{ name, values? \| score?, winner? }], notes? }` → saved play (points computed from `score.yml` when `values` are given) |
| DELETE | `/api/plays/:username/:id` | Delete a play |
| GET | `/api/plays/:username/stats?game=` | Per-game stats: plays, play time, high score, wins/best/average per player |
| POST | `/api/games/reload` | Reload `games/` |

## Commands

```sh
pnpm build   # shared, api, web
pnpm test    # API unit tests
pnpm --filter api test:e2e
pnpm check   # svelte-check
```

## Next steps

- User accounts (today: BGG username stored in the browser)
- api/web Dockerfiles for hosting
