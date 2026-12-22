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
- Status: superseded by ADR-028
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
  remembered like the last names (`mm:playerColors`). Shown on the turn-order badges and the setup draws. Per-player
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
  href); an invalid value makes the game fail to load. Exposed as `GameSummary.website` (`@meeple-marshal/shared`), overridable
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

### ADR-014 — Picker search criteria, BGG thing details and criteria cookie
- Status: accepted (2026-11-30)
- Context: the random picker only filtered on players and a max duration. Users want the criteria of a classic BGG
  random picker: players, min/max playing time, their own min BGG rating, min/max weight, board game family and
  mechanic, with an option to keep the criteria across visits. The BGG collection call gives the user's rating and
  play times, but not weight, families or mechanics.
- Decision:
  - Contract (`packages/shared`): `PickCriteria` (all optional, absent = no filter; families/mechanics by BGG **id**),
    `PickRequest = PickCriteria & { username, count? }` (`maxDuration` removed), `PickOptions` and `BggLink`.
    `LibraryItem` gains `minPlayTime`, `maxPlayTime`, `userRating`, `weight`, `families`, `mechanics`.
  - Sync: `BggClient.fetchCollection` also calls `/xmlapi2/thing?id=…&stats=1` for the owned games, 20 ids per
    request (BGG limit), one request at a time with a 1 s pause and the existing 202/429 retry. Values are stored on
    `bgg_items` (new nullable columns, applied with `drizzle-kit push`); weight 0 and rating "N/A" are stored as unknown.
  - Filter rules (`eligible`): unknown players/time/weight keep the game; the user's rating, family and mechanic are
    "must have", so a missing value excludes it. Time compares BGG's nominal `playingTime` to both bounds. The API
    rejects min > max (400). `GET /api/picker/options/:username` lists the distinct families/mechanics of the games.
  - Web: `/pick` has the criteria form (selects with "Choose…" = no filter, advanced filters toggle). The "save
    criteria" box writes cookie `mm-pick` (versioned JSON `{ v: 1, username, criteria }`, 1 year, `SameSite=Lax`,
    read and written in the browser only since `/pick` has `ssr = false`); unticking deletes it.
- Consequences: + every filter uses real BGG data; + no new table. − a sync now makes `ceil(games / 20)` more BGG
  calls (66 games ≈ 4 calls, a few seconds); a very large collection makes the sync request long. Libraries synced
  before this change have no weight/families until synced again (the picker offers a sync).
- Rejected alternatives: a global `bgg_things` cache keyed by bggId with a TTL (fewer BGG calls across users, but a new
  table and a refresh policy; worth it if syncs become slow); filtering families/mechanics by name (names can change);
  a server-read cookie (no SSR on `/pick`).

### ADR-015 — Picker filter rules shared with the web app (library advanced search)
- Context: the library page uses the "What do we play?" criteria as an advanced search on its game list, with a
  "Pick for me" button drawing one game among the visible ones. Filtering happens in the browser on the library
  already loaded, so it needs the same rules as the API picker.
- Decision: `eligible`, `pickOptions` and `hasCriteria` move to `packages/shared/src/pick.ts`; the API picker service
  re-exports them (its spec still covers them). The criteria form becomes `PickCriteriaFields.svelte` (fields,
  advanced toggle, reset, cookie toggle), used by `PickerPanel` (`/pick`) and the library page. Supported games
  outside the collection are matched on catalogue data (players range, max duration); unknown rating/family/mechanic
  excludes them, as for BGG items. "Pick for me" is a client-side random draw among the visible entries.
- Consequences: + one source of truth for filter rules; + no extra API call (families/mechanics computed client-side).
  − shared now holds a little logic, not only types.

### ADR-016 — `bgg_items` as the single source of the library listing
- Context: the library listing merged per-user BGG rows with the in-memory `games/` catalogue at read time; weight was a
  BGG float, families/mechanics were jsonb, and the user's own rating was stored. Requested: make `bgg_items` the source
  of the listing, drop `user_rating`, weight as `light|medium|hard`, families → tags relation, mechanics → relation table,
  every `game.yml` field in the table, listing from the database only.
- Decision:
  - `bgg_items` becomes one row per game/expansion **shared by every user** (identity `id`, unique nullable `bgg_id` and
    `slug`: catalogue games without BGG id, like the e2e fixture, still get a row). Ownership moves to `library_items`
    (username, item_id). `weight` is the pgEnum `complexity`. Catalogue columns: slug, lang, age, solo, released,
    description, website, melodice_url, cover_credit, designers/developers/artists/publishers (text[]), expansions (jsonb);
    names/descriptions per locale in `bgg_item_translations`.
  - Tags: `tags` (vocabulary, `TAGS` in `@meeple-marshal/shared`) + `bgg_item_tags`. Catalogue games take `game.yml` `tags`; BGG
    games get tags mapped from their BGG categories, mechanics and families (`apps/api/src/library/bgg-tags.ts`),
    unmapped names are dropped. Mechanics: `mechanics` (BGG id, name) + `bgg_item_mechanics`.
  - Merge rule: game.yml wins (name, players, times, complexity, tags); BGG keeps thumbnail and mechanics, and fills
    complexity/tags only when game.yml has none. BGG weight → complexity with the games/README rule (<2 light, ≤3.5
    medium, >3.5 hard, `complexityFromWeight`).
  - `LibraryService` copies the catalogue into the store on every `GamesService` reload (start-up, watch, `POST
    /api/games/reload`); rows of games removed from `games/` lose their catalogue data (deleted when they have no BGG id).
    `get`/`syncBgg` wait for the last copy and read only the store.
  - Picker: `minRating` removed; `minWeight`/`maxWeight` are complexity levels; `familyId` → `tag`. Options: `{ tags,
    mechanics }`. Pick cookie bumped to v2.
- Consequences: + no duplicated game data per user; + listing works without `games/` in memory; + translated names come
  from the DB. − existing `bgg_items` rows were dropped (schema reset, users resync); − owned expansions are computed only
  for catalogue games present in the listing (an expansion owned without its base game is ignored); − the BGG → tag table
  is hand-written and partial.
- Rejected alternatives: keeping per-user rows with copied game.yml data (duplication); storing every BGG family as a tag
  (noisy, untranslated); a SQL data migration (user chose a reset).
- Addendum 2026-11-30: table `bgg_items` renamed `games` (Drizzle identifier `games`); child tables
  (`bgg_item_translations`, `bgg_item_tags`, `bgg_item_mechanics`) keep their names.
- Addendum 2026-11-30 (2): child tables renamed `games_translations`, `games_tags`, `games_mechanics` (Drizzle
  identifiers `gamesTranslations`, `gamesTags`, `gamesMechanics`); the `item_id` column keeps its name.

### ADR-017 — BGG game import as an in-memory background job, followed by polling
- Date: 2026-11-30 · Domain: Library
- Context: a user must be able to add any BGG game to the shared `games` table from its id, with a progress bar showing
  the import step. A BGG `thing` request can take seconds (202/429 retries).
- Decision: `POST /api/bgg/imports { bggId }` answers 202 at once with a job (`BggImport`: id, step, status) and runs
  the import in the background (`BggImportService`); the web polls `GET /api/bgg/imports/:id` every 800 ms. Steps are
  shared (`BGG_IMPORT_STEPS`: queued → fetching → saving → done). Jobs live in memory, finished ones are forgotten
  after 10 minutes; a running import of the same id is reused. Errors are stored untranslated (message key) and
  rendered in the language of each status request. The row is written with `bggRecord` (game.yml data of a catalogue
  game still wins). Only existing `games` columns are filled (no age/description for BGG-only games).
- Consequences: + no new dependency, no DB table; + same merge rules as the collection sync. − a restart loses running
  imports (the user retries); − one API instance only (jobs are not shared between instances).
- Rejected alternatives: SSE/WebSocket progress (more moving parts for 3 steps); a synchronous request (no progress);
  a persisted job table (overkill for a short-lived job).

### ADR-018 — User accounts: email magic link, cookie session, `@me` owner, claim of a BGG username
- Date: 2026-11-30 · Domain: Library & users (touches Scores, Preparation, shared, web)
- Context: the library and the play history were keyed by a BGG username typed in the browser: anyone knowing a
  username could read and change its data, and nothing followed the player across devices. The PRD left the
  authentication method open; the user chose an email magic link, accounts owning library + plays + preferences, and
  keeping the anonymous mode with a "claim" of existing username data.
- Decision:
  - `apps/api/src/auth` (identity): tables `users` (uuid id, unique email, unique nullable normalized `bgg_username`,
    `locale`, `pick_criteria` jsonb), `login_tokens` and `sessions` (only the SHA-256 of a token is stored).
    `POST /api/auth/link { email, next? }` always answers 204 (no account enumeration, one link per email per minute),
    the link is single-use and valid 15 minutes; `POST /api/auth/verify { token }` creates the account on first use and
    sets the httpOnly cookie `mm_session` (30 days, SameSite=Lax, Secure in production); `POST /api/auth/logout`.
    Mail goes through nodemailer when `SMTP_URL` is set, otherwise the link is logged (dev). Links point to
    `WEB_URL/auth/verify`. The web page asks for a click before consuming the token (mail scanners prefetch links).
  - Owner key: library and plays rows keep their `username` column, which now holds an owner key — the normalized
    BGG username (anonymous) or `user:<uuid>` (account). Routes taking `:username` (and the picker `username`) accept
    `@me` (the signed-in account, 401 otherwise). A BGG username linked to an account is only reachable by that account
    (403 `ownerClaimed` for others), whatever the route.
  - `apps/api/src/account` (`/api/me`: GET, PATCH `{ bggUsername?, locale?, pickCriteria? }`, DELETE): linking a BGG
    username moves its anonymous library and plays into the account (union of owned games / manual selection, plays
    re-keyed); deleting the account deletes its library, plays and sessions (GDPR).
  - Web: `user.owner` is `@me` when signed in, else the BGG username; `/login`, `/auth/verify`, `/account` pages; the
    account's locale and pick criteria are restored and saved automatically.
- Consequences: + no new table for library/plays, no data migration (new tables only, `pnpm --filter api db:push`);
  + anonymous mode unchanged for users without an account. − New dependency `nodemailer`; − claiming is first come,
  first served: whoever links a BGG username first gets its anonymous data (BGG offers no ownership proof); − the
  `username` columns are now misnamed (owner keys); − the per-email throttle lives in memory (one API instance).
- Rejected alternatives: passwords (hashing, reset flow, still needs mail); OAuth (third-party apps and credentials per
  provider); new `owner_id` columns with a SQL migration (more churn for the same result); GET-consumed links
  (consumed by mail scanners).

### ADR-019 — Game id `<bgg-name>-<year>` generated for BGG games, stored in `games.slug`
- Context: games imported from BGG had no string id (only the BGG id), while catalogue games are identified by their
  `games/` folder name `<english-name>-<year>`.
- Decision: when a BGG item is first saved (import or collection sync), `LibraryService` gives its row an id
  `bggSlug(name, year, bggId)` = BGG name in kebab-case (as in BGG URLs) + publication year (BGG id instead of a missing
  year or a name without latin letters/digits). A taken id gets `-<bggId>` appended. The id is kept on later saves and
  stored in the existing unique `games.slug` column, exposed as `LibraryItem.id`. Catalogue presence is now read from
  `games.lang` (set on catalogue rows only), no longer from `slug`; `LibraryItem.slug` still means "supported by the app".
- Same convention as `games/` folders: adding a folder whose name equals the generated id keeps the same id. A folder
  without BGG id whose name is held by another BGG row takes it; that row gets `<id>-<bggId>`.
- Consequences: + no schema change nor migration; + one id format for every game. − Rows saved before this change get
  an id only on their next BGG save; − removing a game folder clears the id of its row (it gets a new one on the next
  BGG save). Web routes still use `/games/<bggId>` for games the app does not support.

### ADR-020 — Game listings read the database only; `games/` imported by a seed script
- Context: `GET /api/games` listed the `games/` folders, while the library and the picker read the `games` table, which
  the API filled from `games/` at every start-up and reload. Two sources of truth for "which games exist".
- Decision: every listing reads the `games` table only. `GET /api/games` moves to the Library domain
  (`CatalogController` → `LibraryService.catalogGames`: rows with catalogue data, `toGameSummary`); the loaded files of
  a listed game only add its features (`features`, `hasAutoma`, `hasTheme`, `hasCover`, `locales`, translated expansion
  names). The manual selection checks the slug and expansions against the row. The API no longer writes `games/` into
  a database: `pnpm db:seed` (`apps/api/src/seed.ts`, built with the API, runs `LibraryService.syncCatalog`) does, and
  writes nothing when a game folder fails to load (the game would lose its catalogue data). The in-memory store
  (`LibraryStore.persistent = false`) still seeds itself at start-up and on reload, since no script can reach it.
- Consequences: + one source for listings; + a broken yml no longer detaches a game at start-up. − After adding or
  editing a game folder with PostgreSQL, `pnpm db:seed` must be run before the game is listed / its listed data
  changes; − game pages (`/api/games/:slug`, setup, score, rules, automa) still read the files (features). The play history
  and stats name their games from the database too (`PlaysService` → `LibraryService.catalogGames`; the Plays module
  now imports the Library module).

### ADR-020 — `/games/<id>` for every game, BGG-only games served through `reroute`
- Decision: game lists link every game to `/games/<LibraryItem.id>` (BGG id for rows saved before ids existed).
  `GET /api/bgg/items/:id` accepts a game id or a BGG id. The universal `reroute` hook (`apps/web/src/hooks.ts`) asks
  the API for `/games/<id>`: a game without catalogue data (no `slug`) is served by the internal route
  `/bgg-games/[id]`, the others keep `/games/[slug]`.
- Consequences: + one URL scheme for every game, the catalogue route untouched. − One extra API call when resolving a
  `/games/<id>` page (cached per URL by SvelteKit on the client). The former `bggId` param matcher (`src/params.ts`)
  and its `routes/games/[bggId=bggId]` route are removed.

### ADR-021 — One detail page for every game (supersedes the `reroute` part of ADR-020)
- Decision: `routes/games/[slug]/+layout.ts` loads `GET /api/games/:slug`; on 404 it loads `GET /api/bgg/items/:id`
  and shapes the BGG data as a `GameDetail` (`apps/web/src/lib/bgg-game.ts`), with `supported: false` and the BGG
  thumbnail as cover. A BGG id of a supported game redirects (308) to `/games/<slug>`. BGG-only games show the same
  header and facts, without the companion (tabs, "New game"); their sub-pages (play, score, solo, history) are 404.
  The `reroute` hook and the `/bgg-games/[id]` page are dropped.
- Consequences: + one page and one look for every game; + no extra API call on every `/games/<id>` navigation.
  − A BGG-only page costs one failed `GET /api/games/:slug` before the BGG lookup.

### ADR-022 — Full BGG data saved by the sync (`games.bgg_details`)
- Decision: the BGG sync fetches the `thing` data (`stats=1`) of every owned game **and expansion** and keeps all of
  it as `BggDetails` (`@meeple-marshal/shared`): description (plain text), full image, minimum age, alternate names, designers,
  artists, publishers, categories, families, average rating, geek rating, ratings count, average weight. Stored in one
  nullable jsonb column `games.bgg_details`, apart from the game.yml columns (`description`, `designers`…) so that the
  catalogue data keeps winning and `detachCatalog` never erases BGG data. Returned as `LibraryItem.bgg` by
  `GET /api/bgg/items/:id` only (library and BGG listings stay light). `LibraryItem.age` falls back on the BGG minimum
  age. The BGG-only detail page shows the description and credits.
- Consequences: + one sync gives everything BGG knows, expansions included. − Twice as many `thing` requests when a
  collection has many expansions (20 ids per request, 1 s apart). − Existing databases need `pnpm --filter api db:push`
  (adds a nullable column, no data change); rows get their details at their next sync or import.

### ADR-023 — The `game.yml` data is read from the database only
- Decision: at runtime, every use of the `game.yml` data (and of its translations) reads the `games` table:
  `GET /api/games/:slug` moves to `CatalogController` (`LibraryService.catalogDetail` → `toGameDetail`), and the setup,
  score, plays and automa routes take the name, player count and expansion ids from `LibraryService.catalogGame` +
  `assertExpansions` (404 `gameNotFound` when the game is not seeded). The seed now also stores the available locales
  (`games.locales`) and, per locale, the website, Melodice link, expansion names and text language
  (`bgg_item_translations.website|melodice_url|expansion_names|text_locale`). `GamesService` keeps loading and
  validating the folders (the seed's source) and serves only the companion content (setup, score, aids, automas,
  rules, theme, cover, features); its `list`, `detail` and `assertExpansions` are removed. `POST /api/games/reload`
  moves to `CatalogController` and returns the supported games from the database.
- Consequences: + one source of truth for the game facts, edits in the database show everywhere. − Editing
  `game.yml` needs `pnpm db:seed` before it shows (the in-memory storage still reseeds itself on reload). − Setup,
  score and automa now depend on the Library domain (module imports `LibraryModule`), and their services are async.
  − Existing databases need `pnpm --filter api db:push` (new nullable columns) then `pnpm db:seed`.

### ADR-024 — Game expansions as a relation to expansion rows (`games_expansions`)
- Decision: the jsonb column `games.expansions` and `games_translations.expansion_names` are dropped. The seed writes
  one `games` row of kind `expansion` per game.yml expansion (`catalogExpansionRecord`): it reuses the row of its BGG
  id (BGG sync) when there is one, else the row the game was already linked to for that expansion id; a new row
  without BGG id gets the id `<game id>-<expansion id>`. Its translated names are `games_translations` rows of the
  expansion row (name only). The new table `games_expansions (game_id, expansion_id, key, position)` links a game to
  its expansion rows; `key` is the game.yml expansion id still used by the setup/score conditions and the plays.
  Expansion rows without BGG id that no game links to are deleted after each seed (`deleteOrphanExpansions`).
  Owned expansions are now the linked rows owned on BGG (by row id, not BGG id). `Expansion` (@meeple-marshal/shared) gains
  `gameId`, `year` and `thumbnail`; the game page lists the expansions in an "Expansions" section, linked to their
  own page when they have BGG data.
- Consequences: + one row per expansion, shared by the BGG sync and the catalogue, BGG data (thumbnail, year) shown
  with the game.yml names. − Existing databases need `pnpm --filter api db:push` (drops the two columns, adds the
  table) then `pnpm db:seed`. − BGG-only games still show no expansions (BGG `boardgameexpansion` links not stored).

### ADR-025 — BGG data stored in columns, not in `games.bgg_details` (supersedes the storage part of ADR-022)
- Decision: the jsonb column `games.bgg_details` is dropped. `DrizzleLibraryStore` writes the BGG data into columns:
  the columns shared with game.yml (`description`, `age`, `designers`, `artists`, `publishers`) hold the game.yml value
  on a catalogue row, else BGG's; new columns `image`, `alternate_names` (text[]), `average_rating`, `bayes_average`,
  `average_weight` (real) and `ratings_count`; categories and families become relations like the mechanics
  (`categories` / `games_categories`, `families` / `games_families`). `alternate_names` is always written (at least
  `[]`) when the BGG data was imported, and marks it. The `BggDetails` contract (`LibraryItem.bgg`, `GameRecord.bgg`)
  is unchanged: the store rebuilds it from the columns.
- Consequences: + queryable BGG data (filter or sort by rating, category, family…), one vocabulary per BGG link type.
  − On a catalogue row, the BGG description, age and credits are not kept (game.yml wins and the API never showed
  them). − `detachCatalog` empties the shared columns: a game removed from `games/` loses its BGG description and
  credits until its next sync or import. − Existing databases need `pnpm --filter api db:push` (drops
  `bgg_details`, adds the columns and tables), then a BGG sync or `pnpm --filter api db:import-bgg` to fill them.

### ADR-026 — Melodice link: one per game, built from the game id when missing
- Status: accepted (2026-12-01)
- Context: the Melodice playlist does not depend on the language; `games_translations.melodice_url` (and the
  `melodiceUrl:` override of `i18n/<lang>.yml`) were never used. Melodice playlists follow the `name-year` pattern of
  the game ids.
- Decision: drop `melodice_url` from `games_translations` and the `melodiceUrl` translation override; keep
  `games.melodice_url` (from `game.yml`). The web uses `GameSummary.melodiceUrl` when set, else
  `https://melodice.org/playlist/<slug>/`. The button now only shows on the game being played (`/games/<slug>/play`),
  not on the game sheet.
- Consequences: + every game (BGG-only included) gets a Melodice link; − the built URL may lead to a missing playlist
  when the game id does not match the Melodice one (set `melodiceUrl` in `game.yml` then). Needs `pnpm --filter api
  db:push` (drops the column; its values were derived from the game files, the seed rewrites the rest).

### ADR-027 — Popularity score: anonymous event log aggregated on read, compacted into totals
- Status: accepted (2026-12-01)
- Context: games could only be sorted by BGG rank or by their own data. Users want an in-app popularity ranking built
  from the activity of every user (games added to a library, played, searched) over rolling windows. Search is
  client-side, so the API has no search signal.
- Decision: new domain "Popularity" (`apps/api/src/popularity`, depends on nothing). An append-only, anonymous event
  log `game_events (game_id, kind, created_at)` — no owner key, so nothing to purge on account deletion or move on
  account claiming. Signals: `view` = opening the game page `/games/<id>` (the "searched" signal, once per game per
  browser session), `library` = a game added by hand or newly owned in a BGG sync (expansions ignored, re-adds and
  identical syncs record nothing), `play` = a recorded play. Removing a game or deleting a play keeps its event
  (popularity = activity, not current ownership). Scores are aggregated on read (`count(*) group by`) over rolling
  windows (7 days, 30 days, all time) with weights play ×5, library add ×3, view ×1 (`POPULARITY_WEIGHTS` in
  `@meeple-marshal/shared`). The BGG rank is not part of the score: the web uses it only to break ties of the popularity sort
  (then the name). `pnpm db:compact-popularity` folds events older than 30 days (the longest window, minimum
  `--keep-days`) into `game_event_totals (game_id, kind, count)` and deletes them in one transaction; the all-time
  count is totals + raw events, week/month read raw events only, so every score is unchanged by a compaction.
  `PopularityService.record` never throws, so a popularity write cannot break a library sync or a play.
- Consequences: + simple, exact rolling windows; no personal data; the event table stays small with a periodic
  compaction (cron on the host). − Views are not authenticated: a client can inflate the view count (weight 1, once
  per session in the web) — acceptable for a public hobby project. − Without a periodic compaction the event table
  grows (reads stay correct). − Existing databases need `pnpm --filter api db:push` (additive: two new tables).
  − The in-memory store loses its events on restart.

### ADR-028 — Game images come from the database only (supersedes ADR-002)
- Status: accepted (2026-12-01)
- Context: every supported game now has its BGG data in the `games` table (sync / `db:import-bgg`), thumbnail
  included. The `games/<slug>/cover.*` files duplicated it, weighed on the repository and carried copyright risk.
- Decision: drop the cover files, `coverCredit` (game.yml, `games.cover_credit` column), `detectCover`
  (`apps/api/src/games/cover.ts`), the `GET /api/games/:slug/cover` route and `GameSummary.hasCover|coverCredit`.
  `GameSummary.thumbnail` (from `games.thumbnail`) is the image of the game page header, the game cards and the
  search suggestions, as it already was for BGG-only games.
- Consequences: + one image source for every game, no image in the repository. − A supported game without BGG data
  (no `bggId`, in-memory storage, not yet imported) has no image; − smaller BGG thumbnails instead of ~600 px box art;
  − existing databases need `pnpm --filter api db:push` (drops `cover_credit`, derived from the game files).

### ADR-029 — Game listings: client-side infinite scroll
- Status: accepted (2026-12-01)
- Context: the game search (`/`) and My library (`/library`) render every game at once (160+ cards, more as BGG
  games get imported). Search, filters, criteria, sort and "Pick for me" all run in `GameBrowser.svelte` on the full
  list.
- Decision: keep loading the full list and paginate the rendering only: 24 cards, then 24 more each time a sentinel
  under the grid comes within 600 px of the viewport (`IntersectionObserver`, re-created per page so tall screens
  keep filling); a "Show more" button and a "n of total" status are the fallback. The page resets on any search,
  filter, criteria or sort change; "Pick for me" renders up to the picked game.
- Consequences: + no API or shared-type change, every filter keeps working on the whole list. − The JSON payload is
  not reduced; a server-side paginated API would need the filters and sort moved to the API.

### ADR-030 — `games/` is the initial data: missing games inserted at start-up (amends ADR-020)
- Context: with PostgreSQL, a game folder was only listed after a manual `pnpm db:seed`, because the API skipped
  `games/` when the store was persistent.
- Decision: on start-up and on every `games/` reload, `LibraryService.insertMissingCatalog` inserts the games that have
  no catalogue row yet (matched by slug or BGG id), via `syncCatalog(..., { insertOnly: true })`, which neither
  detaches other catalogue rows nor deletes orphan expansions. Rows already in the database are never updated by the
  API. `pnpm db:seed` stays the explicit way to overwrite rows with the files (and to detach removed games). The
  in-memory store keeps copying the whole catalogue.
- Consequences: + a fresh database is usable right after `db:push` + `pnpm dev`; + data edited in the database is not
  overwritten at start-up. − Editing `game.yml` of an existing game still needs `pnpm db:seed`.

### ADR-031 — Expansions identified by their slug (drops `games_expansions.key`)
- Context: an expansion had two ids: a short `key` scoped to its game (game.yml `expansions[].id`, used by the
  content conditions, stored in `games_expansions.key`) and the `slug` of its own `games` row (`<game>-<key>` or a BGG
  slug). The same expansion shared by two games could carry two keys, and the link table duplicated an identifier.
- Decision: game.yml declares `expansions: [{ slug, name, bggId }]`; the slug follows the game folder convention (BGG
  name in kebab-case + year, as `bggSlug`) and is the slug of the expansion row. Every reference (`when.expansion`,
  pool items, score categories, automa cards, `i18n/<lang>.yml` `expansions`) uses it. `games_expansions` keeps only
  `(game_id, expansion_id, position)`. The seed reuses the row of the BGG id, else the row holding the slug (unless it
  has another BGG id), writes the game.yml slug on it, and frees the slug from any other row (BGG rows get a new one).
- Consequences: + one identifier per expansion, shared across games (Dune Imperium / Uprising); + API and web
  contracts unchanged (`Expansion.id` is now the slug). − longer ids in the game files; − needs `db:push` (column
  dropped) then `pnpm db:seed`; stored `manual.expansions` / `plays.expansions` with old keys would need a rewrite
  (none in the dev database at the time).

### ADR-032 — BGG expansion links kept per game (`games_bgg_expansions`)
- Context: the page of a game without a `games/<slug>/` folder never listed expansions: `games_expansions` only links
  catalogue games (game.yml) to expansion rows, and BGG-only expansions usually have no row.
- Decision: the BGG client reads the outbound `boardgameexpansion` links of a base game (`BggDetails.expansions`);
  they are saved in a new `games_bgg_expansions (item_id, bgg_id, name, position)` relation, with no foreign key to
  the expansion. `GET /api/bgg/items/:id` of a non-catalogue game returns `LibraryItem.expansions` (`Expansion[]`):
  an expansion with a row gets its page (`gameId`), name and thumbnail, the others `id: bgg-<bggId>` and a BGG link.
- Consequences: + expansions shown for every BGG game; + no row needed per expansion. − needs `db:push` (new table);
  − rows saved earlier get their links on their next BGG sync or import only.

### ADR-033 — BGG base games of an expansion, relation matched on BGG ids
- Context: an expansion imported from BGG never showed its base game: `baseGames` only read `games_expansions`
  (game.yml), and the inbound links of the expansion were dropped.
- Decision: the BGG client reads the inbound `boardgameexpansion` links of an expansion (`BggDetails.baseGames`),
  saved in a new `games_bgg_base_games (item_id, bgg_id, name, position)` relation (mirror of
  `games_bgg_expansions`). An expansion's `baseGames` is the union of: catalogue games listing it, games whose
  `games_bgg_expansions` hold its BGG id (new `GameQuery.bggExpansionIds`), and rows matching its own BGG base game
  ids; a base game without row is returned with `bggId` only (`BaseGame.id` is now optional, the web links to BGG).
  No eager import of every expansion at sync (BGG rate limit, hundreds of promos for some games).
- Consequences: + the relation holds whichever side is imported first, without foreign keys between BGG rows;
  + expansions saved before this change still find their base game through the game side. − needs `db:push` (new
  table); − rows saved earlier get their inbound links on their next BGG sync or import only.

### ADR-034 — Expansions and base games read from `games` + `games_expansions` only (supersedes ADR-032, ADR-033)
- Context: ADR-032/033 added `games_bgg_expansions` and `games_bgg_base_games` to store BGG expansion links. Decision
  reverted: no extra tables.
- Decision: both tables dropped (empty at the time) and the BGG link parsing removed. `games_expansions` links are read
  for every game row: a catalogue game keeps `catalog.expansions`, another one gets `GameRecord.expansions`, returned
  as `LibraryItem.expansions` by `GET /api/bgg/items/:id`. A BGG sync keeps those links (`bggRecord`). An expansion's
  `baseGames` only come from `games_expansions` (`BaseGame.id` required again).
- Consequences: + one relation for every expansion link; − a BGG-only game shows expansions only when a link already
  exists in `games_expansions` (nothing creates new ones from BGG data).

### ADR-035 — `games_expansions` links made by the BGG sync of an expansion only
- Context: since ADR-034 a BGG-only game shows expansions only through `games_expansions`, and nothing created those
  links from BGG data.
- Decision: the BGG client reads the inbound `boardgameexpansion` links of an expansion (`BggItem.baseGameIds`, an
  API-internal field, not in `@meeple-marshal/shared` and never stored). When an expansion is synced (collection) or imported,
  `LibraryService.linkBaseGames` adds a `games_expansions` link from each of its BGG base games already saved
  (`LibraryStore.linkExpansions`, appended after the existing links, existing ones kept). Never from the data of a
  base game; never to a catalogue game (its expansions stay the game.yml ones); a base game not saved yet is skipped.
- Consequences: + no new table, a single relation; + base and expansion synced together are linked in one go. − an
  expansion saved before its base game is only linked by its next sync or import; − existing expansion rows get their
  links on their next sync or import.

### ADR-036 — Relations between games (`games_relations`: sequel, re-edition, standalone)
- Context: nothing linked a game to its sequel, its re-editions (Brass: Lancashire → Birmingham) or a standalone
  version of it.
- Decision: new `games_relations (game_id, related_id, type, source)` table, PK `(game_id, related_id)`, both foreign
  keys to `games` (on delete cascade), enums `game_relation_type` (`sequel | reimplementation | standalone`,
  `GAME_RELATION_TYPES` in `@meeple-marshal/shared`) and `game_relation_source` (`catalog | bgg`). A row reads "`game_id` is a
  `type` of `related_id`". Two sources: game.yml `relations: [{ type, slug | bggId }]` written by the catalogue copy
  (a full seed replaces every `catalog` link, the start-up insert only those of the games it adds; a target without
  row is skipped and logged), and the BGG `boardgameimplementation` links (`inbound="true"` = the games it
  reimplements, checked against BGG on Brass: Birmingham) read at every sync / import, both directions, type
  `reimplementation`, `onConflictDoNothing` (a game.yml link wins). BGG has no sequel or standalone link. Read via
  `LibraryStore.findRelations` (both ways) for `GameDetail.relations` and `LibraryItem.relations`
  (`GET /api/games/:slug`, `GET /api/bgg/items/:id`), shown by `GameRelations.svelte` on the game page.
- Consequences: + one generic relation, data-driven (game.yml) and filled from BGG for re-editions; + no row needed
  beyond the two games. − needs `pnpm --filter api db:push` (new table + 2 enums); − existing rows get their BGG
  re-edition links on their next sync or import only; − a game.yml target added later needs a new `pnpm db:seed`.

### ADR-037 — Expansion links stored in `games_relations` (drops `games_expansions`)
- Context: after ADR-036 two tables linked a pair of games: `games_expansions` (expansions) and `games_relations`
  (sequel, re-edition, standalone).
- Decision: one table. `game_relation_type` gets `expansion` (`GAME_LINK_TYPES` in `library.schema.ts`; the shared
  `GAME_RELATION_TYPES` stays the related-game types the web shows) and `games_relations` a nullable `position`
  (order of the expansions of a game). An expansion link reads like the others: `game_id` (the expansion) is an
  `expansion` of `related_id` (its base game), source `catalog` for game.yml `expansions`, `bgg` for links made at the
  sync of an expansion (ADR-035). Only `DrizzleLibraryStore` changes: same `LibraryStore` contract, same API.
  Relation reads and game.yml relation writes leave `type = 'expansion'` rows alone; one link per pair, so an
  existing expansion link is never turned into a relation (the in-memory store mirrors that rule).
- Consequences: + a single relation table between games. − `db:push` drops `games_expansions`: the existing links are
  moved by `apps/api/sql/2026-12-01-expansions-to-games-relations.sql` (save → push → restore; tested on a copy of
  the dev database: 34 links, 30 catalog / 4 BGG); without it, `pnpm db:seed` restores the game.yml links only and
  the BGG ones come back at the next sync of each expansion.

### ADR-038 — Admin role and relations added from the game page
- Context: relations between games only came from game.yml `relations` and BGG re-edition links; an admin should be
  able to add one from a game page without editing files or reseeding.
- Decision: `users.role` (`text`, not null, default `user`; `USER_ROLES = ['user', 'admin']` in `@meeple-marshal/shared`,
  `Account.role`). An account becomes `admin` when its email is in `ADMIN_EMAILS` (comma-separated, applied at
  sign-in) or by setting `users.role` in the database. `AuthService.requireAdmin` → 401 signed out, 403 `adminOnly`.
  `POST /api/games/:id/relations` `{ relatedId, type, reverse }` (`GameRelationRequest`, `:id` = game id of any
  `games` row) writes a `games_relations` link with the new source `admin`, replacing any relation of the pair
  whichever way, and returns the game's relations; 400 for the game itself, 404 for an unknown game, 409 when the pair
  is an expansion link. An admin link is never replaced by a game.yml relation (either way) nor by a BGG link.
  Web: `GameRelations.svelte` shows a "+" button to admins (the card is shown even without relations) opening a form:
  autocomplete over every game (same suggestions as the global search), relation type × direction, submit.
- Consequences: + relations curated from the UI, kept across seeds. − `db:push` needed (`users.role` column, `admin`
  value of `game_relation_source`); an admin relation can only be removed in the database for now (no delete route).

### ADR-039 — BGG import restricted to admins
- Context: importing a BGG game writes into the shared `games` table for every user; any visitor could trigger it.
- Decision: `POST /api/bgg/imports` and `GET /api/bgg/imports/:id` call `AuthService.requireAdmin` (ADR-038):
  401 signed out, 403 `adminOnly`. Web: the "Import from BGG" nav link is only shown to admins; `/import` shows an
  "admins only" message to the other visitors (`import.checking`, `import.adminOnly`).
- Consequences: + no anonymous writes into `games`. − importing needs an admin account (`ADMIN_EMAILS`).

### ADR-040 — Card-deck automa: difficulty variants, tiebreaker, module automa extending the game's
- Context: Lost Ruins of Arnak's solo rival plays a stack of 10 tiles where 5 actions come in green / red / purple
  (Twisted Paths) versions: the player picks how many red (+1 difficulty each) and purple (+2) tiles, the actions are
  picked at random. The back of each tile shows a left/right decision arrow. The Spider and Owl Temples (Twisted Paths
  modules) add an 11th tile. The card-deck format had none of this.
- Decision: generic `automa.yml` fields: `cards[].variants: { <variant>: { title?, text } }`,
  `difficulty: { label, variants: [{ id, label, tag?, color?, points, expansion? }] }`, `tiebreaker: { label, options }`
  and, for a module, `extendsGame: true` (the game's automa — translated cards, difficulty, tiebreaker — plus the
  module's cards, merged per locale in games.service `extendGameAutoma`). The deal lives in
  `apps/api/src/automa/automa-deck.ts` (`dealAutoma`): `counts=red:2,purple:1` picks random cards per variant (fewest
  eligible cards first), `variants=<card>:<variant>,…` replays them (kept by the web in `AutomaProgress.variants`
  across reshuffles and reloads); tiebreaker options are spread evenly over the deck. Contract: `AutomaDeck` in
  `@meeple-marshal/shared`. Web: one picker per offered variant (bounded by the cards left), total level, dealt cards per
  variant, colored badge, tiebreaker under the card.
- Consequences: + any automa with harder variants, a random tiebreaker or scenario cards is pure data, without
  duplicating the base deck. − the tiebreaker is one value per drawn card (Arnak reads it on the next tile's back:
  same distribution, not the same physical tile); the greedy per-variant deal can fall short when variants overlap in
  complex ways (fine for "every card has every variant").

### ADR-041 — Automa round draw (rival objectives)
- Context: Arnak's Rival Objectives mini-expansion (Twisted Paths): at each round, 3 of 5 objective tiles are dealt;
  the rival scores 2 points for each it completes before you; an objective it already completed on its first turn is
  replaced. Nothing in the automa format dealt cards per round nor kept a running score.
- Decision: generic `roundDraw` block in `automa.yml` (`label`, `intro`, `count`, `counts`, `points`, `optional`,
  `expansion`, `cards`), served by `GET …/automa/deck` only with its expansion in play, inherited by `extendsGame`
  module automas. Pure helpers in `@meeple-marshal/shared/round-draw.ts` (`roundDrawDeal` / `Replace` / `Resolve`), state kept
  by the web in `AutomaProgress.draw` (dealt again when the deck runs out = new round; not on a `reshuffle` card).
  Web: `RoundDrawPanel.svelte` (who completed each card first, undo, replace, automa points).
- Consequences: + any "per-round goals" automa is data. − the "first objective worth 4" tweak is not modelled; a new
  round is detected by the deck running out, which fits Arnak (the rival plays its whole stack each round).

### ADR-042 — `withoutExpansion` conditions, conditional and reshuffle automa cards
- Context: Dune: Imperium's House Hagal deck depends on the player count (solo keeps 3 "Arrakeen 1P" cards, two players
  use 3 "Arrakeen 2P" cards and a Reshuffle card) and on expansions removing base cards (Rise of Ix removes Rally
  Troops and Hall of Oratory, Immortality replaces the Carthag cards in solo). Automa cards only had `expansion:` (add).
- Decision: `Condition.withoutExpansion` (slug or list: holds only when none is in play; AND with the other fields;
  works wherever `when:` works, slugs must be declared). Automa cards take `when` (players, expansion,
  withoutExpansion; `picked` rejected at load) and `reshuffle: true` (after it is drawn, the web deals a fresh shuffle).
  `GET …/automa/deck?players=` filters with `matches()`; without `players` it deals for 1 player. The Play page sends
  the session's player count, the Solo tab 1.
- Consequences: + player-count and "removed by an expansion" decks are data. − a card depending on a setup pick
  (e.g. a Leader in play) still needs a "skip if…" text; the "cards left" counter shows the old deal until the next
  draw after a reshuffle card.
### ADR-043 — Automa player count and setup in the game mode step
- Context: the automa (Arnak's rival, Dune's House Hagal) only applies to some player counts (Arnak: solo; Dune:
  1–2 players), yet the *Play* page showed it at any count, and its options (difficulty, round draw) were only picked
  in game.
- Decision: optional `players: { min, max }` in `automa.yml` (absent = any count), served in `AutomaChoice.players`,
  inherited by `extendsGame` module automas; `automaPlays` helper in `@meeple-marshal/shared`. The game mode step
  (`GameConfigForm`) shows an Automa block (on by default + `AutomaOptions` pickers) when the game's own automa plays
  with the current player count; the choice goes to `GameSession.automaSetup`, the in-game `AutomaPanel` starts the
  deck at once with those options (`preset`), and no automa is shown when turned off or out of range.
- Consequences: + per-count automas are data. − a module automa (scenario) drawn at setup uses the game automa's
  options (fine for `extendsGame`; flip decks still ask their counters in game).
- Update (automa seats): `seats` in `automa.yml` (number or per human count, default 1; Dune `{ 1: 2, 2: 1 }`) and
  `automaSeats`. With the automa on, the form adds that many rows to the turn order, named after famous robots / AIs
  (`apps/web/src/lib/robots.ts`), kept in `GameSession.bots` (aligned with `players`): they play in the turn order and
  are on the score sheet, while the setup, aids and deck count humans only (`humanCount`); per-player choices are for
  humans only; remembered names skip them.
### ADR-044 — Caddy reverse proxy (superseded by ADR-045)
- Context: in production the browser calls `/api/…` on the web origin, but only the Vite dev server proxies it;
  the adapter-node server has no `/api` routes.
- Decision: a root `Caddyfile` (`/api/*` → API, rest → SvelteKit server, automatic HTTPS, compression) run by a
  `caddy` service in `docker-compose.yml` under the `proxy` profile (`pnpm proxy:up`); upstreams default to the apps
  on the host (`host.docker.internal`), overridable with `API_UPSTREAM` / `WEB_UPSTREAM`.
- Consequences: + one public origin, no CORS, TLS handled. − behind it, `TRUST_PROXY=1`, `WEB_URL` and the web `ORIGIN` must be set.
- Update (Dockerfiles): `apps/api/Dockerfile` and `apps/web/Dockerfile` (multi-stage, node:22-alpine, built from the
  repo root, `pnpm deploy --prod --legacy` for the runtime deps; the API image keeps the repo layout so `games/` is at
  `/app/games`). `api` and `web` compose services under the `app` profile; Caddy reaches them with
  `API_UPSTREAM=api:3310 WEB_UPSTREAM=web:3000`. Table creation (`db:push`, drizzle-kit is a dev dependency) stays a
  host step.

### ADR-045 — Remove Caddy from the project
- Context: the bundled Caddy proxy (ADR-044) is not wanted in the repo.
- Decision: `Caddyfile`, the `caddy` compose service and volumes, `pnpm proxy:up` and the `SITE_ADDRESS` /
  `API_UPSTREAM` / `WEB_UPSTREAM` variables are removed.
- Consequences: − production needs an external reverse proxy routing `/api/*` to the API (port 3310) and the rest to
  the SvelteKit server (port 3000); the adapter-node server does not forward browser `/api` calls. Dev is unchanged
  (Vite proxies `/api`).

### ADR-046 — SvelteKit relays /api in production; GCP deployment on Cloud Run
- Context: deploying to GCP; a same-origin `/api` is needed (ADR-045) and the session cookie `mm_session` must pass.
  A GCP HTTPS load balancer costs ~18 €/month; Firebase Hosting strips every cookie except `__session`.
- Decision: `apps/web/src/routes/api/[...path]/+server.ts` relays browser `/api/*` calls to `API_URL` (sets
  `X-Forwarded-For` from `getClientAddress()`). Web and API each run as a Cloud Run service (`europe-west1`, images in
  Artifact Registry), PostgreSQL on Neon (free tier), secrets in Secret Manager.
- Consequences: + no reverse proxy to run, 0 € at low traffic. − every browser API call makes one extra hop through
  the web service; the API service URL is public too (clients can reach it directly, bypassing the web).
- Update (CD): a `deploy` job in `ci.yml` (after `check`, push on `main` only) builds, pushes and deploys both
  images tagged with the commit SHA. Keyless auth: Workload Identity Federation (pool/provider `github`, restricted to
  this repo and `refs/heads/main`) impersonating `github-deploy` (run.developer, artifactregistry.writer, actAs on the
  compute SA). The job only changes images; env vars and secrets stay managed with gcloud.
- Update (CD trigger): deploy on a published GitHub release instead of every push on `main` (`release: published`
  trigger, `deploy` job only for that event). The WIF provider condition now requires `event_name == 'release'` and a
  `refs/tags/` ref, so no other event can get deploy credentials.

### ADR-047 — Favourites, "My library" by hand for any game, ⋮ game menu
- Context: games could only be added to the library by hand when the app supports them, the "I own it" checkbox was
  gone from the game list, there were no favourites, and a game in progress could only be abandoned from its Play page.
- Decision: `libraries.favorites` (text[], default `{}`) holds favourite game ids, served as
  `Library.favorites`; `PUT /api/library/:username/favorites/:id` `{ favorite }` (any `games` row of kind `game`,
  owned or not; merged by `moveOwner`). `setManual` accepts any game row of kind `game` (BGG-only games included;
  hand-picked expansions stay for supported games). Web: `GameActionsMenu.svelte` ("⋮", `role="menu"`) on every card
  of `GameBrowser` and in the game page header: favourite, add to / remove from My library (disabled for a game owned
  on BGG: only a sync removes it), and "End the game in progress" when a `GameSession` is saved in the browser — it
  discards it (after a confirm) without recording a play. The game list gets a "Favorites" filter and badges.
- Consequences: + favourites and manual ownership work for every game. − a database needs `pnpm db:push` for the new
  column (additive, no data move); favourites of a game that later loses its row stay in the list until unmarked.

### ADR-048 — Internal-only API, one API instance
- Context: the API was reachable on its own Cloud Run URL, so the client IP it reads from `X-Forwarded-For` could be
  forged; its throttles, BGG queue and import jobs are per process.
- Decision: the API service has `--ingress internal` and `--max-instances 1`; the web reaches it through Direct VPC
  egress. Popularity views are recorded by `POST /api/games/:id/view` for known games only.
- Consequences: + the per-IP sign-in limit holds, no state split between instances. − one API instance caps the
  throughput (enough for the expected load; move the in-memory state to Postgres before raising it); the web needs the
  VPC setup; the `TRUST_PROXY` hop count must be checked again after the network change.

### ADR-049 — SEO: sitemap, robots and head tags rendered by the web
- Context: the app had no sitemap, no meta description or Open Graph tags, and its home page is client-only
  (`ssr = false`), so crawlers saw no title.
- Decision: `/sitemap.xml` and `/robots.txt` are SvelteKit routes (absolute URLs from `ORIGIN`); pages pass a generic
  `seo` field in their load data (`App.PageData`) that the root layout renders (title, description, canonical, OG,
  Twitter); game sheets add schema.org `Game` JSON-LD. Client-only pages get a fallback title/description injected by
  `hooks.server.ts`.
- Consequences: + every game sheet is listed and previewable. − one URL serves every language (cookie), so only one
  language is indexed until locale URLs + hreflang exist; the home page content itself is still not server-rendered.

### ADR-050 — One indexable URL per language: `?lang=` query parameter
- Context: the language came from a cookie or Accept-Language on a single URL, so search engines indexed one language.
- Decision: the web honours `?lang=en|fr|de|es` (hooks.server.ts, before the cookie, then saved in the cookie); every
  page links its four versions with hreflang (+ bare URL as `x-default`) and is canonical to `?lang=<its language>`;
  the sitemap lists every language version. Chosen over `/fr/…` path prefixes: no route move, internal links unchanged.
- Consequences: + all four languages indexable, no routing change. − internal links do not carry `?lang` (the cookie
  keeps the language); a signed-in account's saved language still overrides the URL's once mounted.

### ADR-051 — BGG sync cooldown per library
- Context: every BGG request already goes through one queue (1 request/s), but `POST /library/:username/sync` could be
  replayed at will, and each sync costs 2 collection requests + 1 `thing` request per 20 games.
- Decision: `LibraryService.syncBgg` refuses a sync of a library synced less than 5 minutes ago (429 `bggSyncTooSoon`,
  minutes left in the message) and a concurrent sync of the same library joins the running one. In memory, no config.
- Consequences: + a user (or a script) can no longer flood BGG through the app. − a user adding a game on BGG must wait
  up to 5 minutes to see it; the cooldown does not cover different usernames (the global queue still caps the rate).

### ADR-052 — One library list for the BGG sync and the games added by hand
- Context: the games owned on BGG (`library_items`, replaced by every sync) and the games added by hand
  (`libraries.manual`) were two sources; a BGG game could not be removed in the app.
- Decision: one list, `libraries.manual` (`games` + `expansions`). A BGG sync adds every game of the collection to it,
  and its expansions linked to a catalogue game of the library to that game's owned expansions; it never removes
  anything. `library_items` and `LibraryItem.source` are dropped. Existing data moves with the SQL migration
  `apps/api/migrations/2026-12-05-library-single-list.sql` (run before `db:push`).
- Consequences: + any game can be removed in the app; + one code path for the library listing. − a game removed in the
  app comes back with the next sync while it is in the BGG collection; a game removed on BGG stays until removed in the
  app; BGG expansions of games the app does not support are no longer in the library listing (nothing used them); an
  expansion owned on BGG counts only from the first sync after its catalogue game is in the library.

### ADR-053 — Bot flag in the play players; player names derived from the play history
- Context: automa seats were saved like humans (one robot name per play), so the stats split them; the Play page asked
  for names to be picked again from a list tied to the account.
- Decision: `PlayPlayer.bot` stored in the existing `plays.players` jsonb (no migration); `gameStats` merges every bot
  in one entry the web labels. The name list is `GET /api/plays/:username/players` (distinct human names of the owner's
  plays, most recent first), merged on the web with the browser's last names; no new table or account field.
- Consequences: + works the same signed in (`@me`) and with a BGG username; + nothing to keep in sync. − a new name joins
  the account list only once a play with it is saved; plays saved before still hold robot names as separate players
  (a backfill would be a data migration); names cannot be removed from the list except by deleting their plays.

### ADR-054 — `setAside` option for card-deck automas
- Context: Wingspan Pocket's solo rules set the top Automa card aside unseen after every shuffle, the first one
  included, so each deck runs on 7 of the 8 cards; the intro asked the player to skip a card by hand.
- Decision: `automa.yml` → `setAside: <n>` (default 0, must leave a card): `dealAutoma` drops n cards from every
  shuffled deal. The web already refetches a new deal on each reshuffle, so no web change; only `AutomaDef` gains the
  field in `packages/shared`.
- Consequences: + generic, data-only, deterministic per seed; − the set-aside card is never shown (as in the rules) and
  a set-aside HARD card lowers the effective difficulty for that deck, as with the physical cards.

### ADR-055 — Re-editions inherit their base folder (`reprintOf`, `includedExpansions`)
- Context: a re-edition (e.g. Mage Knight Ultimate Edition) shares almost all content with its base game; copying the
  folder duplicates rules, setup and translations. Some re-editions ship former expansions in the box.
- Decision: `game.yml` → `reprintOf: <base-slug>`: the loader reads every file from the base folder and the
  re-edition's folder, the re-edition winning (yml files merged key by key, lists and `null` replace; rule chapters and
  modules unioned by file/folder name; the base's `theme.css` selector retargeted). `bggId` and `relations` are not
  inherited; a `reimplementation` relation to the base is added. One level only. `includedExpansions: [<slug>]` (declared
  expansions) are resolved at load time (`withIncluded`): `expansion:` naming one is dropped, an element whose
  `when.withoutExpansion` names one is removed, and they leave the optional expansions. All in the Catalogue loader:
  no shared type, DB or web change.
- Consequences: + a re-edition is a few lines; + base fixes reach the re-edition. − a change in the base folder changes
  the re-edition too (override the file when they differ); the re-edition's `game.yml` / i18n must override base-only
  facts (name, description, credits that differ).

### ADR-056 — Reaction-table automa with labelled dice (`reactions`, `dice`, automa-level `expansion`)
- Context: some solo opponents have no deck: Concordia Solitaria's Contrarius carries out the reaction printed on the
  card the human just played, often rolling one of several custom dice (BLK-048). `automa.yml` only knew a shuffled
  card deck or a flip deck.
- Decision: a third automa kind, `reactions` (one per playable card: a `text`, or `options` the player picks), with
  optional `dice` (labelled faces, repeats allowed for weighting). It cannot be combined with the other kinds or
  options. The deck route serves the reactions filtered by expansion and player count like cards; dice are rolled in
  the browser with the shared `rollDice` (no server round trip, same as the flip deck); the last reaction is kept in
  `AutomaProgress.reaction`. Any automa may set `expansion`: `automaPlays(automa, players, expansions)` then offers it
  only with that expansion in play, and the Solo tab asks to tick it. No VP counter (the board track holds the
  automa's score, and its main VP reaction depends on the board).
- Consequences: + reactive automas are data; + reusable for any "the bot reacts to your card" game. − the player must
  pick the card played every turn; − Concordia's real dice faces are still needed before its `automa.yml` ships.

### ADR-057 — A re-edition drops inherited content with `key: null` and blank rule chapters
- Context: a re-edition (e.g. Great Western Trail Second Edition) could not get rid of base content: rule chapters are
  unioned by file name, and `mergeYml` set `key: null` to null instead of removing it, so translations of ids that no
  longer exist kept raising "id inconnu" warnings (and a null could fail a schema).
- Decision: in `mergeYml`, an override `null` deletes the key when the base has it; a null with nothing to remove is kept
  (so `melodiceUrl: null` in a single-folder `game.yml` behaves as before). In `readRules`, a chapter file whose content
  is blank yields no section, so a blank file of the same name in the re-edition (`rules/`, `rules/<lang>/`, module
  rules) removes the base chapter. No new syntax, no shared type change.
- Consequences: + generic, two lines of loader code; − dropping a chapter takes one blank file per language folder
  that has it.

### ADR-058 — Reaction-table questions set by the automa (`prompt`, `optionPrompt`)
- Context: the reaction-table panel always asked "Which card did you play?" / "What did you do with the {card}?". Root's
  Clockwork bots need other questions (which bot is playing, then the suit of its order card).
- Decision: two optional automa-level texts in `automa.yml`, `prompt` and `optionPrompt` (`{card}` = the picked
  reaction's title, replaced by the web), translatable under `automa:` in `i18n/<lang>.yml` (game or module). They are
  only valid with `reactions`: the game fails to load otherwise, like `dice` (same validation style). The deck route
  serves them with the reactions; absent, the web keeps its own i18n strings (`solo.playedCard`, `solo.playedOption`).
- Consequences: + any "the bot reacts to X" game can word its question; no web i18n key added. − the `{card}`
  placeholder is the only one supported.

### ADR-059 — Setup filters on random draws (`filters`, pool item `tags`)
- Context: Spirit Island players want to restrict which Spirits can be drawn at random by complexity (Low → Very
  high). Hard-coding complexity would be a game special case.
- Decision: generic setup format extension. Pool items get optional `tags`; `setup.yml` gets optional `filters`
  (`{ id, pool, label, options: [{ id, label }] }`, shared type `SetupFilter`). `SetupRequest.filters` maps a filter
  id to the option ids kept. The rule lives in `passesFilters` (`@meeple-marshal/shared`), used by the API draw and by
  the form's "Randomize" button: an item is kept if it has a selected tag or none of the filter's options; an empty
  selection does not filter; explicit choices bypass filters; too few items left = `poolTooSmall`. Loading fails on an
  unknown `pool` or duplicate option ids. Texts translate under `setup.filters.<id>` in `i18n/<lang>.yml`. The web
  stores the selection in the session's setup progress so a reload redraws identically. No web i18n key added
  (labels come from game data).
- Consequences: + any game can filter draws by tags (difficulty, faction type…) with data only. − tags are not
  validated against filter options (an unknown tag is simply ignored by filters); − the form does not warn when a
  filter leaves too few items, the API error shows on the setup step instead.

### ADR-060 — Setup difficulty range (pool item `difficulty`, `levels`)
- Context: Spirit Island players want a random setup within a target difficulty (adversary level + scenario + layout…),
  like common community randomizers. Must stay generic.
- Decision: pool items get optional `difficulty` (fixed) or `levels` (difficulty per level, index = level). The API
  draws a uniform random level for every picked item with `levels` (`level` on the resolved pick, chosen items too:
  only the item is the players' choice) and returns `ResolvedSetup.difficulty`, the sum over all picks (helpers
  `hasDifficulty` / `pickDifficulty` in `@meeple-marshal/shared`), only when the game's pools carry difficulties.
  `SetupRequest.difficulty { min?, max? }`: the whole resolution is re-run with the same rng (so the seed still
  reproduces the result) up to 50 times until the total fits, else `difficultyOutOfRange`. The web shows the range
  only for such games (computed from the pools) and keeps it in the session's setup progress.
- Consequences: + any game with rated components gets a target-difficulty randomizer from data. − rejection sampling:
  a narrow range that is reachable but rare may still fail after 50 attempts; − the level is drawn even for an item
  the players chose (they can play another level at the table).


### ADR-061 — Several characters per player (`choose.maxPerPlayer`)
- Context: Spirit Island and Arkham Horror LCG let one player control two Spirits / investigators.
- Decision: `choose.maxPerPlayer` (needs `perPlayer`, ≥ it). `SetupRequest.counts` (step id → items per player) is
  clamped by the shared `playerCounts` helper; `choices` stays one flat slot list in player order, and
  `picksByPlayer` is sliced by those counts. The game form shows +/− in each player's row; counts are kept in the
  session's setup progress.
- Consequences: + generic, data-only. − no cap on the total (e.g. Spirit Island's 6 boards): only the usual
  "pool too small" check; `{players}` still counts players, so step texts must say "per Spirit" where it matters.
- Follow-up: `when.pickCount: { <step>: { min, max } }` (shared `matches`, validated at load like `picked`: an earlier
  drawing step; refused on automa cards) lets steps depend on the number of characters, not players (Spirit Island
  solo / 5-6 Spirits; its `spirits` step moved before `layout` for that).

### ADR-062 — Alternative round targets (`score.yml` → `rounds.targets`)
- Date: 2026-12-07
- Status: accepted
- Context: race-to-N games often offer several game lengths (Odin: 15 by default, 10 short, 20 long); the live tracker
  only knew the fixed `rounds.target`.
- Decision: optional `rounds.targets: number[]` (positive, distinct, different from `target`, needs `target`; load
  error otherwise). Shared `targetOptions` returns `target` + `targets` lowest first. The new-game form shows a
  "Target score" radio group (own fieldset after the expansions, not inside the setup-draw "choices" block, whose
  randomize button does not apply) when there are several options, `target` preselected. The pick is kept as
  `GameSession.target` (absent = `rounds.target`, so older sessions keep working) and passed to the tracker, which
  uses it for the header, last-round banner, `targetReached` and points still needed. Same shape as the automa
  `roundDraw.count` / `counts`.
- Consequences: + data-only per game. − the target cannot be changed once the game has started (back to the form
  from the setup step only); a saved target no longer listed in the file is still used as is.
- Rejected alternatives: storing it in `SetupProgress` (games without setup.yml have none); a select instead of
  radios (two or three values read better as radios).

### ADR-063 — Expansions widen the player count (`expansions[].players`)
- Date: 2026-12-16
- Status: accepted
- Context: some expansions add seats (Food Chain Magnate's Ketchup Mechanism: 6th player; Everdell's Bellfaire: 5–6).
  game.yml accepted `players` on an `expansions:` entry, but the schema dropped it and the setup rejected any count
  outside the base game's `players` (BLK-060).
- Decision: `players?: Range` on the shared `Expansion` (parsed from game.yml), and a shared pure helper
  `playerRange(game, expansions)` = the game's `players` widened by the `players` of each selected expansion (lowest
  min, highest max). The setup API validates against it (the `playerCount` error reports the effective range); the
  new-game form passes it to `PlayerOrder`, recomputed as expansions are ticked. Unticking leaves extra players in
  place (PlayerOrder only hides "add" at its max), the setup API then refuses the count. The value comes from the
  loaded game folder in `toGameSummary`, not from the expansion's `games` row: no schema change, and the row's
  `min/max_players` stay BGG data.
- Consequences: + data-only, no migration. − only the setup checks it: the score sheet, play form and the play page's
  initial clamp still use the game's `players`; library/browse player filters stay on the base range.
- Rejected alternatives: writing it to the expansion row's `min_players` / `max_players` (a BGG sync of the expansion
  would overwrite it, and BGG values of undeclared expansions would widen ranges unintentionally).

### ADR-064 — commitlint through a versioned `commit-msg` git hook
- Date: 2026-12-22
- Status: accepted
- Context: branch and commit naming rules were added to CLAUDE.md; commit messages need a local check.
- Decision: `@commitlint/cli` + `@commitlint/config-conventional` (root dev dependencies), rules in
  `commitlint.config.js` (allowed types, kebab-case scope, header ≤ 72). The hook lives in `.githooks/commit-msg`;
  the root `prepare` script sets `core.hooksPath` to `.githooks` on `pnpm install` (no-op without git, e.g. Docker).
- Consequences: + no hook manager dependency, hook is versioned. − local only: `--no-verify` bypasses it and branch
  names are not checked.
- Rejected alternatives: husky / simple-git-hooks (an extra dependency for one hook).
