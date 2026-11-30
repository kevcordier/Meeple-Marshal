# Architecture — Ultimate Boardgame Companion

> Status: v0.1 — 2026-11-28. Every structural change is recorded in `.claude/memory/ADR.md`.

## Overview

```text
browser ──► apps/web (SvelteKit, :5173) ──/api──► apps/api (NestJS, :3000) ──► PostgreSQL (Drizzle)
                                                       │                       or in-memory storage
                                                       ├──► games/ (yml/md/css files, reloaded in dev)
                                                       └──► BoardGameGeek XML API (BGG_API_TOKEN)
packages/shared: types shared by api and web
```

## Domains

Each domain is a separate space: it owns its files, exposes a contract (routes + types in `packages/shared`)
and does not read another domain's internals. Allowed dependencies are listed for each.

### 1. Catalogue & content

- **Role**: load, validate and serve the games described in `games/`; rules, themes, cover images, translations, modules.
- **Files**: `games/`, `apps/api/src/games`, `apps/api/src/rules`, `apps/api/src/common/i18n.ts`,
  `apps/web/src/routes/games`, `apps/web/src/lib/i18n`, `scripts/new-game.mjs`.
- **Routes**: `GET /api/games`, `/api/games/:slug`, `/theme.css`, `/cover`, `/rules/search`, `POST /api/games/reload`.
- **Depends on**: nothing (foundation domain).

### 2. Library & users

- **Role**: a player's collection (BGG import + manual selection, expansions), user identity.
- **Files**: `apps/api/src/library`, `apps/web/src/lib/user.svelte.ts`, `apps/web/src/lib/session.ts`.
- **Routes**: `/api/library/:username`, `/sync`, `/games/:slug`.
- **Depends on**: Catalogue (`bggId` ↔ slug matching).

### 3. Game preparation

- **Role**: pick a game (filtered random draw) and produce the setup (steps, draws, modules).
- **Files**: `apps/api/src/picker`, `apps/api/src/setup`, `apps/api/src/common/random.ts`,
  `apps/web/src/routes/pick`, `ExpansionPicker.svelte`, `GameConfigForm.svelte`, `SetupChecklist.svelte`.
- **Routes**: `POST /api/picker`, `POST /api/games/:slug/setup`.
- **Depends on**: Catalogue, Library.

### 4. In-game companion

- **Role**: everything used during a game: timer, turn order, game aids (`play.yml`), live round scores
  (`score.yml` → `rounds`, shown instead of the aids; the totals go to the score sheet of the Scores domain),
  rule search, solo automa, Melodice link.
- **Files**: `apps/api/src/automa`, `PlayerOrder.svelte`, `AutomaPanel.svelte`, `FlipDeckPanel.svelte`, `RuleSearch.svelte`,
  `GameInProgress.svelte`, `RoundTracker.svelte`, `apps/web/src/lib/session.ts`, *Play* page `apps/web/src/routes/games/[slug]/play`
  (the game flow: players & choices → setup checklist → game in progress; it also hosts the setup steps of the
  Game preparation domain, the old `/setup` URL redirects to it).
- **Routes**: `GET /api/games/:slug/automa/deck`.
- **Depends on**: Catalogue.

### 5. Scores & stats

- **Role**: score computation (`score.yml`), play recording, history, statistics.
- **Files**: `apps/api/src/scoring`, `apps/api/src/plays`, `apps/web/src/routes/history`,
  `PlayForm.svelte`, `PlayList.svelte`, `GameStatsCard.svelte`.
- **Routes**: `POST /api/games/:slug/score`, `/api/plays/:username` (+ `/stats`, `DELETE /:id`).
- **Depends on**: Catalogue.

## Cross-cutting (shared by all domains)

- `packages/shared`: types, locales and pure helpers used on both sides (`setup.ts`, `facts.ts`, `rounds.ts`, `automa.ts`) — any change here affects BOTH api and web, so verify everything.
- `apps/api/src/common`: zod validation, i18n, randomness.
- `apps/web/src/lib/api.ts`, `format.ts`, `markdown.ts`.

## Principles

1. Game content is **data**; code is **generic**.
2. Stores sit behind an interface (`*.store.ts`): in-memory and Drizzle implementations are interchangeable.
3. Randomness is injectable / seedable for deterministic tests.
4. No hard-coded UI strings; `en.ts` is the reference.
