# Meeple Marshal — Constitution

## What

Public web app that acts as a board game companion: library synced with BoardGameGeek, random game picker,
searchable rules, step-by-step setup, in-game companion (timer, turn order, game aids, solo automa), score sheet,
play history and stats. Interface and content in en / fr / de / es.

## Why

For every board game player: spend less time on logistics (rules, setup, scoring) and more time playing.
Public project, not a SaaS, no billing.

## How

pnpm monorepo (Node >= 22):

- `apps/api` — NestJS API (ESM, Vitest, Drizzle/PostgreSQL or in-memory storage)
- `apps/web` — SvelteKit / Svelte 5 front end (adapter-node)
- `packages/shared` — shared TypeScript types (`@meeple-marshal/shared`)
- `games/<slug>/` — one folder per game (yml + markdown + css), see [games/README.md](games/README.md)
- `scripts/` — tooling (`pnpm new-game <slug> "<Name>"`)

Commands:

```sh
pnpm dev                     # API :3310, web :5310
pnpm build                   # shared, api, web
pnpm test                    # unit tests
pnpm --filter api test:e2e   # API e2e tests
pnpm --filter api lint       # oxlint
pnpm check                   # svelte-check (front-end types)
```

## Golden rule (non-negotiable)

**Never declare a task done without verifying that nothing else is broken.**
Before saying "done", run at least `pnpm build && pnpm test && pnpm check`, plus
`pnpm --filter api test:e2e` when the API is touched. If a check fails or could not run, say so explicitly
with the output — never "it should work".

## Working rules

- **English only**: all text, documentation, code comments, commit messages and identifiers are written in English
  (user-facing translations live in the i18n files).
- **One domain at a time**: respect the boundaries in [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md).
  A change spanning several domains goes through the `orchestrator` agent.
- **Shared types first**: every API ↔ web contract lives in `packages/shared`, never duplicated.
- **Complete i18n**: every new UI key goes into `en.ts` (reference) AND `fr.ts`, `de.ts`, `es.ts`.
  Game files are written in English with English ids; translations go in `i18n/<lang>.yml`.
- **Game content is data**: game-specific logic belongs in `games/<slug>/*.yml`, not in code.
  If the format is not enough, extend the format (generically); never hard-code a special case.
- **Tests**: all API business logic (services) has a `*.spec.ts` next to it. A fixed bug = a test proving it.
- **Small steps**: short, verifiable changes; no unrequested refactor mixed into a feature.
- **No secrets** in code or commits (`.env` is ignored, `BGG_API_TOKEN` comes from the environment).
- **Public content**: do not copy copyrighted rulebook text; rephrase and summarize.
- Ask before any irreversible action (deletion, data migration, push, publishing).

## Branches and commits

- **Never commit directly to `main`**: work on a branch, merged through a pull request
  (only exception: the `chore(release)` commit made by the `release` skill).
- **Branch name**: `<type>/<short-kebab-description>`, or `<type>/<scope>/<short-kebab-description>`
  when a scope helps (e.g. `feat/favorites-library`, `fix/rules-index-memory`, `chore/game/add-terraforming-mars`).
- **Commit message**: [Conventional Commits](https://www.conventionalcommits.org/) —
  `<type>(<scope>): <imperative summary>`, lowercase, no final period, summary ≤ 72 chars
  (e.g. `feat(setup): add solo setup variant`, `fix(perf): read less data for large libraries`).
  Body optional, explains the why. Breaking change: `<type>(<scope>)!:` plus a `BREAKING CHANGE:` footer.
- **Types**: `feat` (new feature), `fix` (bug fix), `perf`, `refactor`, `test`, `docs`, `style`, `build`, `ci`,
  `chore` (tooling, game content: `chore(game)`, releases: `chore(release)` via the `release` skill).
- **Scope**: the domain or area touched (`setup`, `rules`, `library`, `game`, `a11y`…), one word, kebab-case.
- One logical change per commit; the commit must build and pass tests.
- Commit messages are checked by commitlint (`commitlint.config.js`) in the `.githooks/commit-msg` hook,
  enabled by `pnpm install`.

## Project memory (registers)

Keep the registers in [.claude/memory/](.claude/memory/) up to date:

- [ADR.md](.claude/memory/ADR.md) — every architecture or dependency decision.
- [BLOCKERS.md](.claude/memory/BLOCKERS.md) — every bug or blocker, as soon as it shows up.
- [LEARNINGS.md](.claude/memory/LEARNINGS.md) — the fix for a blocker and the lesson to keep.
- [ITERATION_LOG.md](.claude/memory/ITERATION_LOG.md) — one short entry at the end of each session.

Loop: bug found → entry in BLOCKERS → fixed → solution in LEARNINGS (cross-linked, BLOCKERS status set to
"resolved"). Read LEARNINGS before tackling a problem that looks like a past one.

## Documentation

- [docs/PRD.md](docs/PRD.md) — product spec (what, for whom, scope)
- [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) — domains, boundaries, flows
- [README.md](README.md) — getting started, API routes
- [games/README.md](games/README.md) — game file format
- [.claude/agents/orchestrator.md](.claude/agents/orchestrator.md) — planning of complex tasks
