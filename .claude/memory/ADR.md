# ADR — Architecture Decision Records

> One entry per structural decision (dependency, data format, module split, hosting choice…).
> Decisions are never deleted: mark them "superseded by ADR-XXX".

## Template

```
### ADR-001 — <short title>
- Date: YYYY-MM-DD
- Status: proposed | accepted | superseded by ADR-XXX
- Context: why the question comes up
- Decision: what was chosen
- Consequences: what it implies (positive / negative)
- Rejected alternatives: and why
```

## Decisions

### ADR-001 — RulesPal as the default rules source for new games
- Date: 2026-11-28
- Status: accepted
- Context: the `add-game` skill needs a reliable, readable source of rules for each game and its expansions.
- Decision: read rules from rulespal.com (`/<slug>/rulebook`, expansion rulebooks, `/<slug>/faq`); a rulebook
  provided by the user takes precedence; fall back to the publisher's rulebook when a game is missing.
- Consequences: + one consistent, server-rendered source with expansions and a large FAQ. − the text is the
  publisher's copyrighted rulebook, so it must always be rephrased, never copied; long pages get truncated on fetch
  and must be read section by section; RulesPal may lag behind rulebook revisions.
- Rejected alternatives: publisher PDFs only (scattered, not always online); BGG files (uneven quality).

### ADR-002 — Game cover image: a file in the game folder, served by a dedicated route
- Date: 2026-11-28
- Status: accepted
- Context: users want an illustration (cover / box art) per game, shown on the game page and game cards. It must
  stay "game content is data" and must not bloat the API memory (each game is held once per locale).
- Decision: optional `games/<slug>/cover.webp|jpg|png` (exactly one; the extension sets the MIME type; ≤ 1 MB,
  `MAX_COVER_BYTES` in `apps/api/src/games/cover.ts`) and an optional `coverCredit` string in `game.yml`. The loader
  only records the absolute path, MIME type and size (`LoadedGame.cover`, shared by every locale copy) and throws on
  several files or an oversized file, so the game is logged and skipped like other format errors.
  `GameSummary` gets `hasCover` / `coverCredit` (same pattern as `hasTheme`). `GET /api/games/:slug/cover` streams
  the detected file only (no path built from the request, so no traversal) with `Cache-Control: public,
  max-age=86400`; 404 when none. The web uses `/api/games/<slug>/cover` (proxied like `theme.css`) on the game page
  header (with the credit as a caption), catalogue cards and pick results linked to a catalogue game.
- Consequences: + zero new dependency, same mental model as `theme.css`, images cacheable by the browser.
  − no resizing / format conversion server-side (authors must provide a reasonably sized image); a cover replaced
  in production needs a reload; one day of browser cache after a cover change. Covers are copyrighted: only
  rights-cleared images (publisher press kits), credited.
- Rejected alternatives: BGG image URLs (hotlinking, rights and availability not under our control; the BGG
  `thumbnail` is still used for library items not linked to a game); base64 in `game.yml` or in the JSON summary
  (bloats every list response and the in-memory copies); `@nestjs/serve-static` on `games/` (would expose every
  file of the folder, needs extra filtering).

### ADR-003 — Game facts: release date, credits and a shared tag vocabulary
- Date: 2026-11-28
- Status: accepted
- Context: the game page should show the release date, designers, developers, artists, publishers and genre tags,
  in four UI languages, without per-game translation work and without breaking on new content.
- Decision: optional `game.yml` fields `released` ("YYYY" | "YYYY-MM" | "YYYY-MM-DD", a bare YAML year accepted;
  validated by `parseReleased`, an invalid date skips the game), `designers` / `developers` / `artists` /
  `publishers` (name lists, default `[]`, never translated) and `tags` (kebab-case ids, deduplicated).
  `GameSummary` carries `released` + `tags` (useful for later list filtering); `GameDetail` adds the credits
  (`GameCredits`). Tag labels are a single vocabulary in the web i18n files (`tags.<id>`, 40 ids seeded from
  common BGG categories / mechanics); an unknown id is shown humanized (`humanizeTag`). The pure helpers
  (`parseReleased`, `formatReleased` with `Intl.DateTimeFormat` in UTC, `humanizeTag`) live in
  `packages/shared/src/facts.ts`, used by the API (validation) and the web (display), and are tested from the API
  test suite (the only package with a test runner). The web shows a `GameFacts` block in the game header, on the
  game's main page only.
- Consequences: + one source of truth for date rules; tags translated once; content never breaks on a new tag.
  − credits are not localized (by design); adding a tag for good means touching four i18n files; shared helpers are
  tested from `apps/api` until shared/web get their own test runner.
- Rejected alternatives: per-game tag translations in `i18n/<lang>.yml` (repetitive, inconsistent); a closed tag enum
  in zod (a new tag would make content fail to load); a free-text date (no locale formatting, no validation);
  BGG categories fetched live (needs a token, network at runtime, not translated).

### ADR-004 — One game flow page: players → setup → game
- Date: 2026-11-28
- Status: accepted
- Context: "Setup" and "Play" were two separate tabs of the game page, both asking for the player count and
  expansions, and showing the game descriptions above the tools. Players want one button that takes them through
  the whole game, and to skip the setup checklist when the game is already on the table.
- Decision: the game page header gets a "New game" / "Continue the game" button (continue when a session exists in
  `localStorage`). `/games/[slug]/play` becomes a three-step flow with a compact header (back arrow + name, no
  description, facts or tabs): `GameConfigForm` (player names & order, expansions, setup choices) →
  `SetupChecklist` (only when the game has a `setup.yml`; "Start the game" always available, sticky) →
  `GameInProgress` (former play view). `GameSession` gains `phase` ('setup' | 'playing', missing = 'playing' for
  old saved sessions) and `setup` (seed, choices, done steps) so a reload or "Continue" resumes at the right step
  with the same draw; the timer starts when the game starts, not during setup. The Setup and Play tabs are removed;
  `/games/[slug]/setup` is a `+server.ts` 308 redirect to `/play` (query kept) for old links.
- Consequences: + single entry point, player count comes from the names list (one source), setup draws can show
  player names. − the setup steps live in the in-game companion route (cross-domain page, documented in
  ARCHITECTURE); no web test runner, so the flow is verified manually (Playwright walkthrough, EVALS).
- Rejected alternatives: a separate route outside the `[slug]` layout (would duplicate game loading and theme);
  keeping both tabs and only adding the button (duplicated forms, the request was to merge them).

### ADR-005 — Game slug = English name + first release year
- Date: 2026-11-28
- Status: accepted
- Context: the game id is the folder name under `games/`, used in URLs, plays and the library. Without a rule, two
  games sharing a name (reprints, remakes, homonyms) would collide, and contributors picked ids freely.
- Decision: a slug is the official English name in kebab-case followed by the first release year
  (`lost-ruins-of-arnak-2020`). `gameSlugError` (`apps/api/src/games/games.schemas.ts`) is checked when a game
  loads: a folder name that breaks the pattern, a missing `released`, or a year that differs from `released` makes
  the game fail to load (logged, other games unaffected). `pnpm new-game` checks the same pattern and pre-fills
  `released`. `games/lost-ruins-of-arnak` was renamed `games/lost-ruins-of-arnak-2020`.
- Consequences: + unique, readable, predictable ids; the year is a single source of truth checked against
  `released`. − `released` becomes required; plays already stored under an old slug are not migrated (dev data
  only at this point). Expansion, module and step ids are unchanged (scoped to their game).
- Rejected alternatives: BGG id as slug (unreadable URLs, not every game has one); a separate `id` field in
  `game.yml` (two sources of truth with the folder name).

### ADR-005 — Player colours: generic web palette, stored in the session
- Date: 2026-11-28
- Status: accepted
- Context: players want a colour each in the new game form; several players may share a colour, to build teams
  later.
- Decision: a generic palette of 12 pawn colours in `apps/web/src/lib/colors.ts` (ids + CSS values + text
  contrast, labels in `color.<id>` i18n keys). `PlayerOrder` binds `colors` aligned with `players` and moves them
  together; duplicates are allowed. `GameSession.colors` keeps them (web-only, `localStorage`), the last colours are
  remembered like the last names (`ubc:playerColors`). Shown on the turn-order badges and the setup draws. Per-player
  setup choices follow their player when the order changes (`PlayerOrder.onreorder`).
- Consequences: + no API / shared change; ready for teams (same colour id). − colours are not game-specific
  (Arnak's real pawn colours are not offered as such) and not stored with recorded plays yet.
- Rejected alternatives: a `playerColors` list in `game.yml` (more accurate, but needs a format + API change; can be
  added later as an optional override of the palette); a free `<input type="color">` (no names, no team matching).

### ADR-006 — Expansion core content as a module (`modules/<expansion-id>/`)
- Status: **superseded** (2026-11-29) — core contents are now yes/no pool modules, see [LRN-007](LEARNINGS.md).
- Context: an expansion's own content (setup steps, rules chapters) lived in the game's `setup.yml` / `rules/` behind
  `when: { expansion }`, so the rules tab of a game in progress listed every expansion, played or not.
- Decision: a `modules/<id>/` folder may bear an expansion id from `game.yml`; it is loaded like a pool-item module
  and is active whenever the expansion is played (game.yml order). Nothing draws it, so each step requires `after:`
  (load error otherwise). An id that is both an expansion and a pool item is a load error. Its rules carry the
  expansion id as `module`, so `?modules=` filtering works unchanged. Uprising: rise-of-ix, immortality, bloodlines
  migrated (step ids now `<expansion>--setup|rivals|six-player`).
- Consequences: + rules of unplayed expansions hidden in a game; no shared type change. − saved setup checklists of
  sessions in progress lose the ticks of the renamed steps; with "skip setup", `session.modules` stays undefined
  (all rules shown, as before).

### ADR-007 — Ties for first place settled by hand (`score.yml` → `tiebreakRule`)
- Status: accepted (2026-11-29)
- Context: some tiebreakers cannot be entered as numbers (e.g. Uprising: "who took a Reveal turn most recently"),
  and Uprising's score sheet now only records final Victory Points.
- Decision: optional markdown `tiebreakRule` in `score.yml` (translatable as `score.tiebreakRule`), exposed as
  `ScoreDef.tiebreakRule`. When players still share rank 1, the score page shows it and lets the players pick the
  winner (or a shared victory). The API reuses the hand-picked `winner` flag; the other players of that tie move
  down by the number of winners picked in it (1, 1 → 1, 2).
- Consequences: + generic, no per-game code; numeric `tiebreakers` still apply first. − ranks of hand-settled ties
  depend on the players' choice, not only on the values entered.

### ADR-008 — Official website of a game (`game.yml` → `website`)
- Status: accepted (2026-11-29)
- Context: players want a link to the game's official page (publisher product page) from the game page.
- Decision: optional `website` in `game.yml`, modelled on `melodiceUrl`: validated as an absolute **http(s)** URL
  (`z.url({ protocol: /^https?$/ })`, so `javascript:` and other schemes are rejected, the value ends up in an
  href); an invalid value makes the game fail to load. Exposed as `GameSummary.website` (`@ubc/shared`), overridable
  per language by `website:` in `i18n/<lang>.yml` (localized publisher page), like `melodiceUrl`. The web shows it in
  the "about the game" block (`GameFacts.svelte`, label `game.facts.website`, host name as link text, new tab,
  `rel="noopener noreferrer"`). First use: `flip-7-2024` → The Op Games product page.
- Consequences: + generic, no per-game code; one more optional field in the list payload. − `melodiceUrl` still
  accepts any URL scheme (not changed here, to keep the step small).
- Rejected alternatives: a detail-only field next to the credits (cleaner payload, but would diverge from the
  `melodiceUrl` flow and its translation override); free text without validation.

### ADR-009 — Live round scores (`score.yml` → `rounds`)
- Status: accepted (2026-11-29)
- Context: race-to-N games over several rounds (Flip 7) need a running score with a per-round calculation on the
  Play page, not static aids; the calculation differs per game and must stay data, not code.
- Decision: optional `rounds` block in `score.yml`: `target` (the game ends at the end of the round in which a total
  reaches it), `category` (score category receiving the final total, default the first; must have no multiplier nor
  table) and `calculator`, a list of fields typed `pick` (chips, sum of values, `unique`), `number`, `multiplier`
  (`factor`, `appliesTo` pick/number ids), `bonus` (`points`, generic `autoWhen: { field, count }` on a pick field)
  and `zero`. Round score = zero → 0, else Σ(field × its multipliers) + bonuses. The zod schema checks every
  cross-reference (load error otherwise); texts translate under `score.rounds.calculator.<id>`. Types and the pure
  computation (`roundScore`, `isFieldOn`, `rankTotals`, `targetReached`) live in `packages/shared/src/rounds.ts`, one
  implementation used by the web and tested from the API suite (same pattern as ADR-003). The web
  `RoundTracker.svelte` replaces the play.yml aids in `GameInProgress` when `score.rounds` exists, drives the session
  round counter (Next round button hidden), keeps its state in `GameSession.tracker` (localStorage, like the rest of
  the session) and hands the totals to the existing score sheet (`/score?from=play`), which records the play through
  the existing plays flow and settles ties with `tiebreakRule` (ADR-007). The `playAids` feature is also set by
  `score.rounds`. Flip 7: calculator added, `play.yml` removed.
- Consequences: + generic, no per-game code, no API route nor play contract change, one score computation.
  − round details are not stored with the recorded play (only the total); a field type beyond the five needs a format
  change; a game with both a tracker and play.yml aids only shows the tracker (play.yml still sets `rotateFirstPlayer`).
- Rejected alternatives: computing round scores in the API (a round trip per tap, and the web would still need the
  same logic offline); a free-form formula string (needs a parser, harder to validate and to render as a UI); a new
  play contract with per-round scores (out of scope, the totals fit the existing score sheet).

### ADR-010 — `when.expansion` accepts a list of ids ("any of")
- Status: accepted (2026-11-29)
- Context: some content ships in several boxes (Spirit Island: Branch & Claw and Jagged Earth both bring the Event
  deck and the Beasts/Wilds/Disease/Strife tokens). A single `when.expansion` id forced the content onto one box and
  "without X" notes in the other ([BLK-011](BLOCKERS.md)).
- Decision: in a `when` condition (setup steps, module steps, play.yml turn steps and actions), `expansion` is either
  one id or a non-empty list meaning "any of these expansions is in play". Shared type `Condition.expansion:
  string | string[]`; `conditionExpansions()` in `packages/shared/src/setup.ts` normalizes it and `matches()` tests
  "any of" (one implementation for the API and the web). Zod: `id | id[] (min 1)`. New load check in
  `GamesService.loadGame`: every expansion id used by the content (each id of a list, plus the single `expansion:` of
  pool items, score categories and automa cards) must be declared in `game.yml`, otherwise the game is skipped with
  an error log (`undeclaredExpansions`). Web game form: a yes/no module draw whose condition lists several
  expansions is grouped under the first selected one, in the `game.yml` expansion order (stable, independent of the
  list order).
- Consequences: + generic, backward compatible (single id unchanged), typos in expansion ids now fail loudly.
  − pool items, score categories and automa cards still take one id (no need yet); no "all of" form (two steps or a
  `picked` condition cover it if ever needed).
- Rejected alternatives: duplicating steps per expansion (duplicate texts and translations, both shown with both
  boxes); a separate `anyExpansion:` field (two fields for one concept); an expression language (overkill).

### ADR-011 — Game complexity and BGG link
- Status: accepted (2026-11-29)
- Context: the game page should tell how heavy a game is and link to its BoardGameGeek page.
- Decision: optional `complexity: light | medium | hard` in `game.yml` (Zod enum from `COMPLEXITIES` in
  `packages/shared/src/facts.ts`; an invalid value skips the game). Rule of thumb from the BGG weight: < 2 light,
  2–3.5 medium, > 3.5 hard. The BGG link is **derived** from the existing `bggId` (`bggUrl()` in shared →
  `GameSummary.bggUrl`), not a new yml field. Both shown in the "about the game" block, labels in the web i18n.
- Consequences: + no duplicated data (id and URL cannot disagree), one enum shared by API and web.
  − three levels only (coarser than the BGG weight); not used by the picker yet.
- Rejected alternatives: a `bggUrl:` field in `game.yml` (redundant with `bggId`); storing the numeric BGG weight
  (changes over time, too precise for players).

### ADR-012 — Flip-deck automa (`automa.yml` → `flipDeck`)
- Status: accepted (2026-11-30)
- Context: Mage Knight's Dummy player is a stateful automated player (growing deck of colored cards, crystals,
  variable number of flips per turn, ends the round when its deck is empty). The automa format only had a fixed deck
  of text cards ([BLK-013](BLOCKERS.md)).
- Decision: `automa.yml` accepts an optional `flipDeck` block next to `cards` (now optional; at least one of them is
  required). Shared type `FlipDeckDef` + pure helpers `flipDeckStart` / `flipDeckTurn` / `flipDeckNewRound` in
  `packages/shared/src/automa.ts`, with an injectable random generator. The deck is stored as counts per color.
  The API validates it (Zod: unique color ids, deck colors declared), translates labels
  (`automa.flipDeck.colors/counters/addCard/addCounter/emptyDeck`) and returns it from the existing
  `GET /automa/deck` route. The web simulates it client-side in `FlipDeckPanel.svelte` (inside `AutomaPanel`); its
  state is kept in `AutomaProgress.flip`, so the Play page session saves it like the card deck progress.
- Consequences: + generic data (colors, counts, flip rule, gains), backward compatible, deterministic tests; the player
  no longer handles the Dummy's cards. − one fixed extra-flip rule ("per counter of the last card's color"); gains are
  one card and one counter per round, entered by hand; client-side randomness (Math.random) in the web.
- Rejected alternatives: modelling the Dummy as automa cards (misleading, the deck changes every round); a
  Mage-Knight-specific component (hard-coded game logic); an expression/scripting language for automas (overkill).

### ADR-013 — Module automas and flip-deck options (Mage Knight's Volkare)
- Status: accepted (2026-11-30)
- Context: The Lost Legion's scenarios replace the Dummy player with **Volkare**, whose deck (Basic Actions, Spells,
  Wounds) is revealed one card per turn, is never reshuffled, keeps acting once empty (frenzy) and whose card meanings
  differ per scenario. A game had a single `automa.yml`, and the flip deck always had counters, reshuffled each round and
  stopped when empty.
- Decision: (1) `flipDeck` gains optional per-color `text` (shown with the flipped cards), optional `counters`,
  `reshuffle` (default true) and `onEmpty: end-round | repeat` (default end-round); shared helpers and Zod updated,
  backward compatible. (2) A scenario module may bring `modules/<id>/automa.yml` (+ `automa:` in its i18n files), loaded
  and translated by `GamesService` into `LoadedGame.moduleAutomas`; `GameDetail.automas` lists the game's own automa then
  the module ones; `GET /automa/deck?module=<id>` serves one. The Play page uses the automa of a module drawn at setup
  (else the game's), the Solo tab offers a choice.
- Consequences: + scenario-specific opponents stay data-only and generic; + no change for existing games. − only one
  module automa is used on the Play page (the first drawn module that has one); the Solo tab lists every automa,
  whatever the owned expansions.
- Rejected alternatives: several automas in one `automa.yml` with conditions (duplicates the module mechanism); one
  generic Volkare text for both scenarios (his behaviour differs: exploring vs. walking to the portal).
