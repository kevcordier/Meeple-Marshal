# PRD — Ultimate Boardgame Companion

> Status: draft v0.1 — 2026-11-28. Living document: update it whenever the scope changes.

## 1. Vision

A public web app that supports board game players from picking a game to the final score, so they spend less time
on logistics and more time playing.

## 2. Target audience

- **Casual player**: wants to pick a game quickly and set it up without rereading the whole rulebook.
- **Regular player / collector**: has a BoardGameGeek collection, wants stats and a play history.
- **Solo player**: wants a convenient automa without handling cards.
- Languages: English (default), French, German, Spanish.

## 3. Problems to solve

1. "What do we play tonight?" — pick from one's collection based on player count and available time.
2. Setup is long and error-prone (variants by player count, expansions, modules).
3. Finding a rule mid-game takes too long.
4. Scoring is tedious and the play history gets lost.

## 4. Functional scope (by domain, see ARCHITECTURE.md)

| Domain | Features | State |
| --- | --- | --- |
| Catalogue & content | Game pages, searchable markdown rules, themes, cover images, translations, modules | Done |
| Library & users | BGG collection sync, manual selection, owned expansions | Done (no accounts) |
| Game preparation | Filtered random pick, step-by-step setup with draws | Done |
| In-game companion | Timer, turn order, game aids, live round scores with a per-game calculator (race to N points), rule search, automa, Melodice playlist | Done |
| Scores & stats | Computed score sheet, play history, per-game/per-player stats | Done |

## 5. Out of scope (for now)

- Monetization, subscriptions, billing (not a SaaS).
- Online / remote multiplayer.
- Full reproduction of copyrighted rulebooks.

## 6. Planned next steps

- User accounts (today: BGG username stored in the browser).
- api/web Dockerfiles and public hosting.
- Growing the catalogue (new games via `pnpm new-game`).

## 7. Non-functional requirements

- **Public**: baseline security (input validation with zod, no exposed secrets), GDPR once accounts exist.
- **Performance**: usable on mobile around a table (average network).
- **Accessibility**: readable, sufficient contrast, touch-friendly.
- **i18n**: no hard-coded strings; key parity checked by TypeScript.

## 8. Success metrics (to be defined)

- Number of games in the catalogue, plays recorded per week, average setup time.

## 9. Open questions

- Authentication method for accounts (OAuth? magic link?).
- Target host and production database.
- Content contribution policy (community-submitted game files?).
