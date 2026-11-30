# EVALS — Verification log

> Record of the checks actually run (golden rule): build, tests, manual checks, reviews.
> Write down the real result, failures included.

## Template

```
### EVAL — YYYY-MM-DD — <task evaluated>
- pnpm build: ✅ / ❌
- pnpm test: ✅ / ❌ (n tests)
- pnpm check: ✅ / ❌
- pnpm --filter api test:e2e: ✅ / ❌ / n/a
- Manual check: what was tried in the app
- Notes: regressions, tech debt noted
```

## Evaluations

### EVAL — 2026-11-28 — game facts: release date, credits, tags (ADR-003)
- pnpm build: ✅
- pnpm test: ✅ (72 tests, 27 new in `apps/api/src/games/facts.spec.ts`)
- pnpm check: ✅ (344 files, 0 errors, 0 warnings)
- pnpm --filter api lint: ✅ (0 errors; the 2 pre-existing warnings: scoring.service.ts:43, library.service.ts:43)
- pnpm --filter api test:e2e: ❌ 7 failed / 8 — the same pre-existing BLK-002 failures, no new failure
- Manual check: built API on :3999 (in-memory, `GAMES_WATCH=false`, real `games/`):
  `/api/games/lost-ruins-of-arnak?lang=en` and `?lang=fr` return `released: "2020"`, 5 tags,
  `designers: ["Mín & Elwen"]`, `publishers: ["Czech Games Edition"]`, empty `developers` / `artists`; the fr
  list returns `released` + `tags` but no credits; no WARN/ERROR in the logs.
- Notes: the `GameFacts` block was checked by build + svelte-check only, not in a browser. Arnak developers /
  artists not verifiable (BLK-003).

### EVAL — 2026-11-28 — game cover image (ADR-002)
- pnpm build: ✅
- pnpm test: ✅ (45 tests, 11 new in `apps/api/src/games/cover.spec.ts`)
- pnpm check: ✅ (0 errors, 0 warnings)
- pnpm --filter api lint: ✅ (0 errors; the 2 pre-existing warnings: scoring.service.ts:43, library.service.ts:43)
- pnpm --filter api test:e2e: ❌ 7 failed / 8 — the same pre-existing BLK-002 failures, no new failure
- Manual check: built API on :3999 (`DATABASE_URL=`, `GAMES_WATCH=false`, `GAMES_DIR` = scratch copy of `games/`
  plus fixture games). `/api/games` (en and fr): `cover-test` → `hasCover: true` + `coverCredit`,
  `lost-ruins-of-arnak` → `hasCover: false`. `/api/games/cover-test/cover` → 200, `Content-Type: image/png`,
  `Cache-Control: public, max-age=86400`, bytes identical to the file. Arnak cover → 404; unknown game → 404
  `gameNotFound`; `..%2F..%2Fetc/cover` and `cover.png` paths → 404. After `POST /api/games/reload`: a `cover.jpg`
  game → `image/jpeg`; a 2 MB `cover.jpg` game skipped with `cover.jpg is 2000000 bytes, the limit is 1048576 bytes`.
- Notes: web rendering (game header, catalogue cards, pick results) checked by build + svelte-check only, not
  in a browser. No e2e test for the route yet: the e2e suite reads the real `games/` folder (BLK-002).

### EVAL — 2026-11-28 — fix BLK-001 (bgg.client.spec.ts)
- pnpm build: ✅
- pnpm test: ✅ (34 tests)
- pnpm check: ✅
- pnpm --filter api test:e2e: ❌ 7 failed / 8 — pre-existing, unrelated: BLK-002
- pnpm --filter api lint: ✅ (2 pre-existing warnings: scoring.service.ts:43, library.service.ts:43)
- Manual check: temporarily changed the expected key to `bggError` → the test fails, so the assertion bites.

### EVAL — 2026-11-28 — `add-game` skill (.claude/skills/add-game)
- pnpm build: ✅
- pnpm test: ❌ (1 failed / 34 — pre-existing, unrelated: BLK-001)
- pnpm check: ✅ (0 errors, 0 warnings)
- pnpm --filter api test:e2e: n/a (no API code touched)
- Manual check: ran the skill's validation step against `lost-ruins-of-arnak` (API on :3999, in-memory storage):
  game listed, detail OK in en/fr/de/es, rule search OK, no WARN/ERROR for the game.
- Notes: API log messages are still in French (games.service.ts) — tech debt vs. the English-only rule.

### EVAL — 2026-11-28 — Merged setup + play into one game flow (ADR-004)
- pnpm build: ✅ (no warnings)
- pnpm test: ✅ (72 tests)
- pnpm check: ✅ (0 errors, 0 warnings)
- pnpm --filter api test:e2e: n/a (web only, no API code touched)
- Manual check (Playwright, dev servers, lost-ruins-of-arnak): sheet shows "▶ New game" and tabs Rules/Score/History;
  click → /play step 1 (compact header, stepper) → "Next: setup" → 8 steps; a checked step survives a reload;
  back on the sheet the button reads "▶ Continue the game" and resumes the setup; sticky "Start the game" → game
  view (step 3, timer); "New game" then "Already set up? Start the game" from step 1 goes straight to the game;
  `/setup?players=3` → 308 to `/play?players=3`; no console errors or warnings.

### EVAL — 2026-11-28 — New game step 1: sticky buttons on top, expansions first, no random expansions
- pnpm build: ✅ · pnpm test: ✅ (72 tests) · pnpm check: ✅ (0 errors, 0 warnings) · e2e: n/a (web only)
- Manual check (Playwright): expansions picker first, action buttons pinned at the top while scrolling;
  1 expansion checked, "Random choices" ×5 → still the same 1 expansion, choices drawn; no console errors.

### EVAL — 2026-11-28 — Game slug = English name + release year (ADR-005)
- pnpm build: ✅
- pnpm test: ✅ (83 tests, incl. new `gameSlugError` cases and loader skips for no-year / wrong-year / missing `released`)
- pnpm check: ✅ (0 errors, 0 warnings)
- pnpm --filter api lint: ✅ (2 pre-existing warnings in scoring/library services, untouched)
- pnpm --filter api test:e2e: ❌ 7/8 — pre-existing BLK-002 (`marchands-de-brume` no longer exists); the play test
  using `lost-ruins-of-arnak-2020` passes.
- Manual: `pnpm new-game azul "Azul"` refused with usage; `azul-2017` created with `released: 2017` (then removed).

### EVAL — 2026-11-28 — Player colours, players listed after the setup choices (ADR-005)
- pnpm build: ✅ (no warnings) · pnpm test: ✅ (72 tests) · pnpm check: ✅ (0 errors, 0 warnings) · e2e: n/a (web only)
- Manual check (Playwright, `lost-ruins-of-arnak-2020`): form order = buttons > expansions > choices > players;
  Bob set to Alice's colour (red, shared OK); Alice picked "The Mystic" then moved down → the leader stays with
  Alice; game view badges both red; no console errors.
- Note: the game folder was renamed `lost-ruins-of-arnak` → `lost-ruins-of-arnak-2020` during the session (not by
  this change); old URLs / saved sessions with the old slug now give "Unknown game".

### EVAL — 2026-11-28 — New game: Dune: Imperium – Uprising (`dune-imperium-uprising-2023`)
- Game load (API on :3999, in-memory): ✅ listed; `?lang=en|fr|de|es` all OK (rules served in each language,
  58 sections); rule search OK in en and fr; no WARN/ERROR for the slug in the API log.
- Setup (`POST /setup`): 1 player → `rivals` step; 4 players → no rivals/six-player; `choam` → `choam-contracts`
  step and Shaddam Corrino IV in the leader draw (never drawn without it over 8 seeds); 6 players → six-player
  step, no 1–4 board / leaders steps.
- pnpm build: ✅ · pnpm test: ✅ (83 tests) · pnpm check: ✅ (0 errors, 0 warnings) · e2e: n/a (no API code touched)

### EVAL — 2026-11-28 — Uprising: CHOAM as a base-game module (not an expansion)
- API: `expansions` empty; setup steps `modules` (pool none/choam); choam picked → `choam--contracts` after
  `modules` and `choam--shaddam` after `leaders`; none picked → no CHOAM step; module rules served and searchable
  (`?modules=choam`); en/fr/de/es load, no WARN/ERROR for the slug.
- pnpm build: ✅ · pnpm test: ✅ (83 tests) · pnpm check: ✅ (0 errors, 0 warnings) · e2e: n/a (no API code touched)

### EVAL — 2026-11-28 — Uprising: one yes/no step per module (modules are combinable)
- API: step `choam-module` (pool no-choam / choam) in en/fr/de/es; `choam` → `choam--contracts` + `choam--shaddam`,
  `no-choam` → no module step; no WARN/ERROR for the slug.
- pnpm build: ✅ · pnpm test: ✅ (83 tests) · pnpm check: ✅ (0 errors, 0 warnings) · e2e: n/a (no API code touched)

### EVAL — 2026-11-28 — Per-player draws (leaders…) chosen in the player list
- Web: `choose.perPlayer` steps render one select per player in `PlayerOrder` rows (generic `extra` snippet),
  next to the name (own line under 540px); other draws stay in the choices block. Not checked in a browser.
- pnpm build: ✅ · pnpm test: ✅ (83 tests) · pnpm check: ✅ (0 errors, 0 warnings) · e2e: n/a (no API code touched)

### EVAL — 2026-11-28 — Uprising: Rise of Ix expansion + Epic game module
- API: en/fr/de/es load (69 rule sections), no WARN/ERROR after fixing BLK-005; setup with rise-of-ix + choam +
  epic-game → `choam--contracts`, `choam--ix-contracts`, `epic-game--conflict-deck` right after `conflict-deck`,
  `rise-of-ix`, `epic-game--starting-deck`, `epic-game--intrigue-troops`; solo + rise-of-ix → `rivals-ix`;
  Ix leaders never drawn without the expansion (6 seeds).
- pnpm build: ✅ · pnpm test: ✅ (83 tests) · pnpm check: ✅ (0 errors, 0 warnings) · e2e: n/a (no API code touched)

### EVAL — 2026-11-28 — Uprising cover image
- `cover.jpg` 600×600, 86 KB (from the user's box art, resized with `sips`), `coverCredit: Box art © Dire Wolf`;
  `/api/games/dune-imperium-uprising-2023/cover` → 200 `image/jpeg`; en/fr/de/es load, no WARN/ERROR.
- pnpm build: ✅ · pnpm test: ✅ (83 tests) · pnpm check: ✅ (0 errors, 0 warnings)

### EVAL — 2026-11-28 — Uprising: Immortality expansion + "Go to 11" module
- API: en/fr/de/es load (81 rule sections), no WARN/ERROR; setup: immortality → `immortality` step; solo →
  `rivals-immortality`; go-to-11 → `go-to-11--target` after `player-colours`; rise-of-ix + immortality + choam +
  epic + go-to-11 all combine (incl. `epic-game--immortality`). FR rule search ("greffe") OK.
- pnpm build: ✅ · pnpm test: ✅ (83 tests) · pnpm check: ✅ (0 errors, 0 warnings) · e2e: n/a (no API code touched)

### EVAL — 2026-11-28 — Uprising: Ix and Immortality content cross-checked with the official PDFs
- Immortality PDF (16 p.) read in full: setup, tracks, specimens, Graft, Family Atomics, variants, solo, icons all
  match `rules/12-immortality.md` and the setup step; no change needed.
- Rise of Ix PDF: component counts, Tech/Shipping/Dreadnought numbers, Rival rules, Epic setup match; no change.

### EVAL — 2026-11-28 — Uprising: credits from the BGG credits page
- `game.yml`: developers and artists added, BGG-check comment replaced; tags aligned on BGG categories/mechanisms
  (`drafting` added; `strategy`, `hand-management` dropped). Original publisher only, as for Arnak.
- pnpm build: ✅ · pnpm test: ✅ (83 tests) · pnpm check: ✅ (0 errors, 0 warnings)
- e2e: ❌ 7/8 — pre-existing BLK-002 (`marchands-de-brume` missing), unrelated; Uprising is listed by the API.

### EVAL — 2026-11-28 — BLK-002 fixed: e2e suite on fixture games
- pnpm build: ✅ · pnpm test: ✅ (83 tests) · pnpm check: ✅ (0 errors, 0 warnings) · e2e: ✅ (8/8)
- pnpm --filter api lint: 2 pre-existing warnings (scoring.service.ts, library.service.ts), none in touched files.

### EVAL — 2026-11-28 — API lint warnings cleared
- `scoring.service.ts`: unused `i` in `sorted.map` removed; `library.service.ts`: ternary used as a statement
  replaced by `if/else`. No behavior change.
- pnpm --filter api lint: ✅ (0 warnings) · pnpm build: ✅ · pnpm test: ✅ (83) · pnpm check: ✅ · e2e: ✅ (8/8)

### EVAL — 2026-11-28 — Uprising: Bloodlines expansion + Tech Module
- API: en/fr/de/es load (97 rule sections), no WARN/ERROR; setup: bloodlines + tech-module → `tech-module--embassy`,
  `bloodlines`, `tech-module--kota-odax` after `leaders`; solo + Ix + CHOAM + tech → `choam--bloodlines-contracts`,
  `tech-module--with-rise-of-ix`, `tech-module--rivals`, `rivals-bloodlines`; 6 players → `six-player-bloodlines`;
  Bloodlines leaders never drawn without the expansion (6 seeds).
- pnpm build: ✅ · pnpm test: ✅ (83 tests) · pnpm check: ✅ (0 errors, 0 warnings) · e2e: n/a (no API code touched)

### EVAL — 2026-11-28 — Play step 1 renamed "Game mode", modules grouped per expansion
- pnpm build: ✅ · pnpm test: ✅ (83 tests) · pnpm check: ✅ (0 errors, 0 warnings) · e2e: n/a (web only)
- Not checked in a browser (layout of the per-expansion sub-sections to eyeball).

### EVAL — 2026-11-28 — Expansion core module + module checkboxes
- pnpm build: ✅ · pnpm test: ✅ (83 tests) · pnpm check: ✅ (0 errors, 0 warnings) · e2e: n/a (web only)
- Not checked in a browser.

### EVAL — 2026-11-28 — Expansion modules moved to the choices block + random modules
- pnpm build: ✅ · pnpm test: ✅ (83 tests) · pnpm check: ✅ (0 errors, 0 warnings) · e2e: n/a (web only)
- Not checked in a browser.

### EVAL — 2026-11-28 — Random modules also draws expansions' core content
- pnpm build: ✅ · pnpm test: ✅ (83 tests) · pnpm check: ✅ (0 errors, 0 warnings) · e2e: n/a (web only)

### EVAL — 2026-11-29 — Expansion modules (`modules/<expansion-id>/`)
- Uprising resolve: solo + Ix + Immortality + Bloodlines + Tech → `bloodlines--setup` after tech-module-choice,
  `rise-of-ix--setup`, `immortality--setup` after conflict-deck, `*--rivals` after rivals; modules
  rise-of-ix,immortality,bloodlines,go-to-11,tech-module; fr titles translated; 6 players → `bloodlines--six-player`;
  no expansion → no module. Rules: each expansion chapter tagged with its module (fr). No WARN at load.
- pnpm build: ✅ · pnpm test: ✅ (86, +3 setup spec) · pnpm check: ✅ (0/0) · e2e: ✅ (8/8) · api lint: ✅

### EVAL — 2026-11-29 — Module display name (`name:`), Uprising expansion modules renamed
- pnpm build: ✅ · pnpm test: ✅ (87, +1 name spec) · pnpm check: ✅ (0/0) · e2e: ✅ (8/8) · api lint: ✅

### EVAL — 2026-11-29 — Expansion core contents as yes/no modules (BLK-007)
- New specs: core module grafted only when chosen; Tech Module without Sardaukar Commanders; `choam--ix-contracts`
  and `tech-module--with-rise-of-ix` follow the Tech Tiles choice, not the expansion; fr titles; rules by module.
- pnpm build: ✅ · pnpm test: ✅ (87) · pnpm check: ✅ (0/0) · e2e: ✅ (8/8) · api lint: ✅ · no WARN at load

### EVAL — 2026-11-29 — Draw number removed from the setup progress line
- `setup.progress` no longer shows the seed (en/fr/de/es); the seed is kept internally (same draw on reload/locale change).
- pnpm build: ✅ · pnpm test: ✅ (87) · pnpm check: ✅ (0/0) · API untouched (no e2e)

### EVAL — 2026-11-29 — "New draw" button and "Rules for this setup" link removed
- Removed from SetupChecklist + `setup.reroll` / `setup.rulesLink` keys (en/fr/de/es).
- pnpm build: ✅ · pnpm test: ✅ (87) · pnpm check: ✅ (0/0) · API untouched (no e2e)

### EVAL — 2026-11-29 — Setup footer (Previous / Next) + scroll to the current step
- Sticky footer in SetupChecklist: Next checks the current step, Previous unchecks the one before; Next becomes
  "Start the game" once every step is done. Current step scrolled into view (centered) on every change.
  New keys `setup.previous` / `setup.next` (en/fr/de/es).
- pnpm build: ✅ · pnpm test: ✅ (87) · pnpm check: ✅ (0/0) · API untouched (no e2e) · not checked in a browser

### EVAL — 2026-11-29 — Feature icons in the game list
- `GameSummary.features` (`GAME_FEATURES`: rules, setup, playAids, score, automa) computed from the game folder
  (non-empty files only); `GameFeatures.svelte` shows one inline-SVG icon per feature on each library card,
  label as tooltip + screen-reader text. Keys `game.features.*` (en/fr/de/es). New spec `features.spec.ts` (4 tests).
- pnpm build: ✅ · pnpm test: ✅ (91) · pnpm check: ✅ (0/0) · e2e: ✅ (8/8) · api lint: ✅ · not checked in a browser
- Real games: Dune Uprising and Arnak → rules, setup, playAids, score.

### EVAL — 2026-11-29 — New game: Brass: Birmingham (2018)
- `games/brass-birmingham-2018/`: game.yml, setup (2/3/4-player card removal), score (by era + tiebreakers), play aids,
  6 rules chapters, theme; i18n + rules in fr/de/es. Data only, no code change.
- API load: listed, en/fr/de/es OK, setup filtered by player count, rule search (en, fr) OK, no WARN/ERROR.
- pnpm build: ✅ · pnpm test: ✅ (91) · pnpm check: ✅ (0/0) · API untouched (no e2e) · not checked in a browser
- Follow-up: cover.jpg added (600 px, 107 KB, `/cover` → 200 image/jpeg), BGG credits applied; build ✅ · test ✅ (91) · check ✅ (0/0)
- Follow-up 2: cross-check with the Roxley rulebook PDF v2018.11 (BLK-008): en/fr/de/es fixed, no WARN at load;
  build ✅ · test ✅ (91) · check ✅ (0/0)

### EVAL — 2026-11-29 — Dune Uprising i18n warnings fixed
- Removed `play.actions` from i18n/{fr,de,es}.yml (play.yml no longer has actions). Load: no WARN.
- pnpm build: ✅ · pnpm test: ✅ (91) · pnpm check: ✅ (0/0) · e2e: ✅ (8/8) · api lint: ✅

### EVAL — 2026-11-29 — Dune Uprising score reduced to final Victory Points
- score.yml: single `victory-points` category (no breakdown, no tiebreakers); i18n fr/de/es updated. Load: no WARN.
- pnpm build: ✅ · pnpm test: ✅ (91) · pnpm check: ✅ (0/0) · e2e: ✅ (8/8) · api lint: ✅

### EVAL — 2026-11-29 — New game: Ark Nova (2021)
- `games/ark-nova-2021/` (BGG 342942): game.yml (BGG credits from the user), setup (zoo-map pool A / 0 / advanced
  with `picked` steps, 2-player blocking, 4-player projects, solo variants), score (appeal − target number +
  projects tiebreaker), play aids (turn, break, end; 6 actions), 8 rules chapters, theme, cover (box art © Feuerland
  Spiele, 492×600 jpg, 78 KB); i18n + rules in fr/de/es. Data only, no code change.
- Source: Feuerland English rulebook v1.0 (PDF from the user, text extracted with PDFKit) + RulesPal FAQ.
- API load: listed, en/fr/de/es OK, setup filtered at 1/2/4 players, rule search en/fr/de/es OK, `/cover` 200
  image/jpeg, no WARN/ERROR for the game (after BLK-009).
- pnpm build: ✅ · pnpm test: ✅ (91) · pnpm check: ✅ (0/0) · API untouched (no e2e) · not checked in a browser

### EVAL — 2026-11-29 — Tie for first place: tiebreak rule + winner picked by hand
- `ScoreDef.tiebreakRule` (score.yml + i18n), Dune Uprising rule in en/fr/de/es; score page shows the rule and a
  winner picker (or shared victory) on a tie; API re-ranks the other tied players (ADR-007). Specs: plays (+2),
  translate (+1).
- pnpm build: ✅ · pnpm test: ✅ (94) · pnpm check: ✅ (0/0) · e2e: ✅ (8/8) · api lint: ✅ · no WARN at load
  · not checked in a browser

### EVAL — 2026-11-29 — Ark Nova: Marine Worlds expansion + official German terms
- `marine-worlds` (BGG 368966) in game.yml; 7 setup steps (components/replacements, reputation bonus tile, new
  Association board + universities, action-card draft multi/solo, solo appeal tile, wooden pieces), play aids (waves,
  aquariums, new university), rules chapter 09; fr (Mondes Marins), de (Wasserwelten), es (Mundos Marinos).
- Source: official Feuerland German rulebook V1 "Arche Nova: Wasserwelten" (no English PDF on the publisher site);
  RulesPal transcription only used as a cross-check. German files aligned with the official terms (Attraktion, Ruf,
  Verbandstableau, Endwertungskarten, Zuschnappen, Register, Sonderbauwerke, Markierungssteine…).
- API load: en/fr/de/es OK with localized expansion names, setup with/without the expansion at 1/3 players, rule
  search per language, no WARN/ERROR for the game.
- pnpm build: ✅ · pnpm test: ✅ (94) · pnpm check: ✅ (0/0) · API untouched (no e2e) · not checked in a browser

### EVAL — 2026-11-29 — Brass Birmingham score reduced to final Victory Points
- score.yml: single `victory-points` category; income/money tiebreakers moved to `tiebreakRule` (en/fr/de/es).
- pnpm build: ✅ · pnpm test: ✅ (94) · pnpm check: ✅ (0/0) · e2e: ✅ (8/8) · api lint: ✅ · no WARN at load

### EVAL — 2026-11-29 — New game: Flip 7
- `flip-7-2024` (BGG 420087, confirmed later via the official publisher page): setup (3 steps), single running-total score category + tiebreakRule (one
  more round for everyone), play aids (6 round steps, scoring/Flip 7/action cards), 4 rules chapters, fr/de/es.
- Source: The Op Games rulebook (Ruleset Edition 3.1) and FAQ via RulesPal, rephrased.
- API load: listed, en/fr/de/es OK, rule search en/de OK, no WARN/ERROR for the game.
- pnpm build: ✅ · pnpm test: ✅ (94) · pnpm check: ✅ · API untouched (no e2e) · not checked in a browser

### EVAL — 2026-11-29 — New game: Magical Athlete
- `magical-athlete-2025` (BGG 454103, from a BGG search result): setup (7 steps per player count, racer pool of 36
  drawn as the draft lines: 16 cards at 2 players, 4 per player at 3–6), score = gold/silver/bronze chips +
  tiebreakRule (shared win), play aids (4 races, 5 turn steps, terms and Wild Wilds spaces), 7 rules chapters, fr/de/es.
- New tag `racing` (README vocabulary + en/fr/de/es web i18n).
- Source: CMYK rulebook (2025, PDF via RulesPal: text + rendered racer cards), RulesPal FAQ, rephrased.
- API load: listed, en/fr/de/es OK, setup draws checked at 2/3/6 players, rule search en/fr OK, no WARN/ERROR.
- pnpm build: ✅ · pnpm test: ✅ (94) · pnpm check: ✅ (0/0) · API untouched (no e2e) · not checked in a browser

### EVAL — 2026-11-29 — Game format: official `website` (ADR-008)
- New tests in `apps/api/src/games/facts.spec.ts`: schema accepts an http(s) URL / null / absent and rejects
  `example.com/game`, `not a url`, `/products/game`, `javascript:alert(1)`, `ftp://…`, `42`; the service exposes the
  website in every locale, a `fr.yml` override replaces it in French only, a game with an invalid website is skipped.
- pnpm build: ✅ · pnpm test: ✅ (103) · pnpm check: ✅ (0/0) · e2e: ✅ (8/8) · api lint: ✅
- API run (in-memory): `/api/games/flip-7-2024` → `website: https://theop.games/products/flip-7` (en and fr),
  `bggId: 420087`; a game without the field has no `website` key; 6 games loaded, no game WARN/ERROR (only the two
  expected "DATABASE_URL absent" warnings). Not checked in a browser.

### EVAL — 2026-11-29 — Official website for every game
- `website:` added to the 5 other games (publisher pages: Feuerland EN + DE override in ark-nova i18n/de.yml, Roxley,
  Dire Wolf Digital, Czech Games Edition, CMYK). Roxley and CMYK product pages returned HTTP 429 to the fetch: URLs
  taken from the links on their verified homepages.
- API load: website returned for all 6 games, Ark Nova de → German page, no WARN/ERROR (besides DATABASE_URL notices).
- pnpm build: ✅ · pnpm test: ✅ (103) · pnpm check: ✅ · API untouched (no e2e) · not checked in a browser

### EVAL — 2026-11-29 — Flip 7 cover
- `games/flip-7-2024/cover.jpg` (box art supplied by the user, 600×762, 148 KB) + `coverCredit: Box art © The Op Games`.
- API: `/cover` 200 image/jpeg, coverCredit returned, no WARN/ERROR.
- pnpm build: ✅ · pnpm test: ✅ (103) · pnpm check: ✅ · not checked in a browser

### EVAL — 2026-11-29 — Live round scores (ADR-009) + Flip 7 calculator
- New `apps/api/src/games/rounds.spec.ts` (26 tests): schema accepts the Flip 7 block (category defaults to the first
  one), a block without calculator, no block; rejects unknown / non-point `appliesTo`, unknown `autoWhen.field`,
  duplicate field ids, unknown type, duplicate pick values, unknown / missing / multiplied category. `roundScore`:
  12+9+7+3 ×2 +4 = 66; 0..6 = 36 (auto Flip 7); 0..6 ×2 = 57; manual bonus; bust = 0; modifiers only +10 = 10;
  x2 without numbers = 0; typed points without calculator; stacked multipliers on a number field. `rankTotals`
  (highest / lowest wins, ties), `targetReached`. Service: game with rounds and no play.yml loads with features
  `playAids, score`; fr calculator labels/hints translated, untranslated ones kept, ids and order unchanged.
- pnpm build: ✅ · pnpm test: ✅ (129, was 103) · pnpm check: ✅ (0 errors / 0 warnings) · e2e: ✅ (8/8) · api lint: ✅
- API run (PORT=3999, in-memory): flip-7-2024 in en/fr/de/es has `score.rounds` (target 200, category points,
  5 translated fields; Bust = Sauté / Überzogen / Pasado), no `play`; 6 games loaded, no game WARN/ERROR (only the
  two "DATABASE_URL absent" notices).
- Browser (Playwright, the user's running dev servers, 390×844): tracker shown, no aids, no "Next round" button in
  the turn order; P1 66, P2 36 with Flip 7 auto-ticked and disabled, P3 bust 0; totals survive a reload; "Edit the
  last round" puts the round back in the entry row and the turn-order round back to 1; last-round banner at 207;
  game over "Player 1 wins with 207 points!"; "Play one more round" then game over again; "Record the play" →
  score sheet prefilled 207 / 44 / 0; no horizontal overflow; French labels OK; no console errors. A play was not
  saved (no username in the test browser).

### EVAL — 2026-11-29 — New game: Spirit Island
- Sources: official rulebook PDF (via RulesPal, text extracted with PDFKit) for setup, turn, scoring, difficulty
  chart and credits; Wikipedia + Greater Than Games shop page for year/publisher. BGG credits 403, XML API 401
  (no token).
- API run (PORT=3999, in-memory): `spirit-island-2017` listed; detail OK in en/fr/de/es; rule search OK
  (cascade / Fléau / Ödnis / Plaga); setup POST 2 players (fr) resolves the pools, 1 player adds the `solo` step;
  cover 200 image/jpeg; no game WARN/ERROR (only the two "DATABASE_URL absent" notices).
- pnpm build: ✅ · pnpm test: ✅ (129) · pnpm check: ✅ (0 errors / 0 warnings) · e2e: not run (no API code touched).

### EVAL — 2026-11-29 — Spirit Island: Branch & Claw and Jagged Earth
- Sources: RulesPal rulebook pages for both expansions (full server-rendered text, converted with textutil).
  Expansion BGG ids not verifiable (BGG 403, Dice Tower 403): left `bggId: null`.
- API run (PORT=3999, in-memory): detail OK in en/fr/de/es with both expansions; rule search OK (badlands /
  Discorde / Ödland / Bestias); setup POST with 5 players for [], [branch-and-claw], [jagged-earth], both: the
  `branch-and-claw`, `jagged-earth`, `starting-tokens` steps appear only with their expansion, `large-island` at 5+
  players; 6 players + both expansions in de OK; no game WARN/ERROR.
- pnpm build: ✅ · pnpm test: ✅ (129) · pnpm check: ✅ (0 errors / 0 warnings) · e2e: not run (no API code touched).

### EVAL — 2026-11-29 — `when.expansion` list ("any of", ADR-010) + Spirit Island
- New spec `apps/api/src/games/conditions.spec.ts` (9 tests): single id / list matching, list + players, normalization,
  `undeclaredExpansions`, load of a game with a list, setup resolve with either expansion and none, rejection at load of
  an undeclared id in a setup list, a play.yml list, a pool item, and of an empty list (errors checked in the log).
- API run (PORT=3999, in-memory, GAMES_WATCH=false): `/api/games` lists all 7 games; setup POST spirit-island-2017,
  2 players: `starting-tokens` present with [jagged-earth] and [branch-and-claw], absent with []; `jagged-earth` step no
  longer has the "Without Branch & Claw" bullet; detail fr 200; log WARN/ERROR: only the two "DATABASE_URL absent"
  notices.
- pnpm build: ✅ · pnpm test: ✅ (138, 14 files) · pnpm check: ✅ (0 errors / 0 warnings) · e2e: ✅ (8) ·
  api lint: ✅ (no findings).
- Not done: manual browser check of the game form grouping and the Play page aids.

### EVAL — 2026-11-29 — Spirit Island: Feather & Flame and Nature Incarnate
- Sources: RulesPal rulebook pages (feather-flame, promo-pack-1, promo-pack-2, nature-incarnate), text via textutil.
- API run (PORT=3999, in-memory): 7 games listed; spirit-island-2017 detail OK in en/fr/de/es; rule search OK
  (Incarna / Inkarna / Escocia); setup POST with each new expansion shows its step; 4 players + all 4 expansions in
  es OK; no game WARN/ERROR.
- pnpm build: ✅ · pnpm test: ✅ (138) · pnpm check: ✅ (0 errors / 0 warnings) · e2e: not run (content only; it
  passed 8/8 after ADR-010 earlier today).

### EVAL — 2026-11-29 — Game complexity + BGG link (ADR-011)
- facts.spec.ts: +9 tests (`bggUrl`, complexity accepted / rejected, summary fields in every locale, game with an
  invalid complexity skipped).
- API run (PORT=3999, in-memory): all 7 games listed with `complexity` and `bggUrl`; flip-7-2024 detail fr OK;
  no WARN/ERROR in the log.
- pnpm build: ✅ · pnpm test: ✅ (148, 14 files) · pnpm check: ✅ (0 errors / 0 warnings) · e2e: ✅ (8) ·
  api lint: ✅ (no findings).
- Not done: manual browser check of the "about the game" block.

### EVAL — 2026-11-29 — The Lord of the Rings: Fate of the Fellowship (new game)
- Sources: RulesPal rulebook page + its PDF (image-only: text via macOS Vision OCR), RulesPal FAQ (4 answers read).
- API run (PORT=3999, in-memory): 8 games listed; detail OK in en/fr/de/es (official localized names); rule search
  OK (Nazgûl / Fondcombe / Schicksalsberg / Sigilo); setup POST at 1, 2, 3, 4 and 5 players picks the right
  character step (4 / 3 / 5 / 7 / 9 draws); each of the 5 difficulty levels gives the right objectives count
  (3/3/4/4/5 + Destroy the One Ring) and player deck step (4/5/5/6/6 stacks); no game WARN/ERROR.
- pnpm build: ✅ · pnpm test: ✅ (148, 14 files) · pnpm check: ✅ (0 errors / 0 warnings) · e2e: not run (content
  only, no API code touched).
- Not done: manual browser check of the game pages.

### EVAL — 2026-11-29 — Gloomhaven (new game)
- Sources: RulesPal rulebook page (full text, read in two passes), BGG credits pasted by the user, user cover image.
- API run (PORT=3999, in-memory): gloomhaven-2017 listed; detail OK in en/fr/de/es (12 setup steps, 18 play aids,
  4 score categories); rule search OK (focus / repos); cover 200 image/jpeg; no game WARN/ERROR.
- pnpm build: ✅ · pnpm test: ✅ (148) · pnpm check: ✅ · e2e: not run (content only, no API code touched).
- Not done: manual browser check of the game pages.

### EVAL — 2026-11-29 — Harmonies (new game)
- Sources: RulesPal rulebook page + its linked PDF (text via PDFKit; point tables and solo sun table are graphics,
  read from page renders), BGG credits pasted by the user, user cover image.
- API run (PORT=3999, in-memory): harmonies-2024 listed; detail OK in en/fr/de/es; rule search OK (river / rivière /
  Fluss / río); cover 200 image/jpeg; solo setup gives the solo board / 3 cards steps and no first-player step;
  3-player setup draws the natures-spirits module (5 seeds out of 6) with its translated step; no game WARN/ERROR.
- pnpm build: ✅ · pnpm test: ✅ (148, 14 files) · pnpm check: ✅ (0 errors / 0 warnings) · e2e: not run (content
  only, no API code touched).
- Not done: manual browser check of the game pages.

### EVAL — 2026-11-29 — Azul (new game)
- Sources: RulesPal rulebook page + its linked PDF (Next Move Games, © 2018 Plan B Games; text via PDFKit, floor
  penalties checked against the rulebook example), BGG credits pasted by the user, Next Move Games product page
  (2–4 players, 8+, 30–45 min), user cover image (resized to 600 px jpg, 204 KB).
- API run (PORT=3999, in-memory): azul-2017 listed; detail OK in en/fr/de/es; rule search OK (floor / plancher);
  cover 200 image/jpeg; 3-player setup gives the 7-factory step and a wall-side pick; no game WARN/ERROR.
- pnpm build: ✅ · pnpm test: ✅ (148, 14 files) · pnpm check: ✅ (0 errors / 0 warnings) · e2e: not run (content
  only, no API code touched).
- Not done: manual browser check of the game pages.

### EVAL — 2026-11-29 — BLK-012 fix (rule search snippets keep hyphens)
- 3 new specs in `rules.service.spec.ts` (stripMarkdown ×2, Azul snippet).
- pnpm build: ✅ · pnpm test: ✅ (151, 14 files) · pnpm check: ✅ (0 errors / 0 warnings) · api lint: ✅ ·
  api e2e: ✅ (8).

### EVAL — 2026-11-30 — Catan (new game)
- Sources: RulesPal rulebook page + its linked PDF (Catan Studio 5th edition, © 2020 Catan GmbH; text via PDFKit),
  BGG credits pasted by the user, user cover image (599×600 jpg, 116 KB, kept as is).
- API run (PORT=3999, in-memory): catan-1995 listed; detail OK in en/fr/de/es; rule search OK (robber / voleur /
  Räuber / ladrón); cover 200 image/jpeg; 3-player beginner setup shows the "no red position" step; variable setup
  shows terrain/harbours/numbers + 2 placement rounds; no game WARN/ERROR.
- First load failed: unquoted `text:` containing ": " in setup.yml (YAML compact-mapping error) — fixed by quoting.
- pnpm build: ✅ · pnpm test: ✅ (151, 14 files) · pnpm check: ✅ (0 errors / 0 warnings) · e2e: not run (content
  only, no API code touched).
- Not done: manual browser check of the game pages.

### EVAL — 2026-11-30 — Mage Knight Board Game (new game)
- Sources: Mage Knight Ultimate Edition rulebook + scenario book PDF (WizKids 2018; base-game rules and scenarios;
  text via PDFKit), RulesPal summary page (incomplete, see LRN-012), BGG credits pasted by the user, user cover image
  (1200 px → 600 px jpg, 95 KB).
- API run (PORT=3999, in-memory): mage-knight-board-game-2011 listed; detail OK in en/fr/de/es (46 rule sections,
  translated name / play aids / score); rule search OK (dummy / fictif); cover 200 image/jpeg; setup checked for
  1 player (solo scenario pool, Dummy steps, Solo Conquest module steps), 2 players + Blitz Cooperation (module
  Dummy/cards/power/tactics steps), 3 and 4 players (4-player pool without cooperative scenarios); no game WARN/ERROR.
- pnpm build: ✅ · pnpm test: ✅ (151, 14 files) · pnpm check: ✅ (0 errors / 0 warnings) · e2e: not run (content
  only, no API code touched).
- Not done: manual browser check of the game pages.

### EVAL — 2026-11-30 — Catan: the 8 official expansions
- Sources: RulesPal rulebook pages (server-rendered text, converted with an HTML-to-text script) for Seafarers,
  Cities & Knights (almanac card list truncated, not needed), Traders & Barbarians (2023 edition), Explorers & Pirates
  and the 4 5–6 player extensions. BGG ids of the expansions not verifiable (BLK-003: empty `BGG_API_TOKEN`) → `null`.
- API run (PORT=3999, in-memory): catan-1995 listed; detail OK in en/fr/de/es (expansion names translated); setup
  checked for: base 4p (only base maps offered), Seafarers Cloth for Catan + C&K + T&B variants, 5p + 5–6 + Pirate
  Islands + C&K + event cards (fr/de/es), beginner map with 5p, E&P scenario 5; rule search OK (metropolis /
  métropole with `modules=cities-knights`, pirate, Piratennest, caravanas); cover 200 image/jpeg; no game WARN/ERROR.
- Bug found and fixed: BLK-014 (comma in inline-mapping titles, 3 files) → LRN-013.
- pnpm build: ✅ · pnpm test: ✅ (151, 14 files) · pnpm check: ✅ (0 errors / 0 warnings) · e2e: not run (content
  only, no API code touched).
- Not done: manual browser check of the game pages.

### EVAL — 2026-11-30 — Catan: expansion BGG ids + Explorers & Pirates 5–6
- User-provided BGG ids: 5–6 2807, Seafarers 5–6 4103, Cities & Knights 5–6 4101, Traders & Barbarians 5–6 34691,
  Explorers & Pirates 135378 (my memory guess 102104 was wrong), Explorers & Pirates 5–6 144419 (a 9th expansion my
  earlier text wrongly said did not exist). Seafarers 325, Cities & Knights 926, Traders & Barbarians 27760 kept from
  memory, not contradicted by the user, not checked on BGG.
- Added `explorers-and-pirates-five-six` (RulesPal rulebook): setup step `ep-five-six`, rules section in chapter 10,
  en/fr/de/es; fixed the "no 5–6 extension" sentence in 4 languages; `five-six-supply` no longer shown with E&P maps.
- YAML null scan: clean. API: loads, expansion names/ids in 4 languages, 6-player E&P setup OK, no WARN/ERROR.
- pnpm build ✅ · pnpm test ✅ (151) · pnpm check ✅ (0/0) · e2e not run (content only).

### EVAL — 2026-11-30 — Flip-deck automa (Mage Knight Dummy player simulator)
- New specs `apps/api/src/automa/flip-deck.spec.ts` (11): weighted draw, start, 3 flips + extra per counter, no extra,
  partial flip then end-of-round announcement, new round gains, disallowed gains, determinism, schema errors, card
  automa unchanged, Mage Knight automa served and translated (fr).
- API run: `GET /automa/deck?lang=de` returns the translated `flipDeck`; game features include `automa`; no WARN/ERROR.
- Browser (headless Chrome driven over CDP, Solo tab in fr, against the running dev server): set crystals (2 green,
  1 blue), start, 3 turns (one with "+2 extra cards"), deck emptied → end of round announced and button disabled,
  new round with red card + white crystal → "Round 2". Not checked: persistence on the Play page after a reload (the
  Solo tab does not save progress, as before).
- pnpm build: ✅ · pnpm test: ✅ (162, 15 files) · pnpm check: ✅ (0 errors / 0 warnings) · api lint: ✅ ·
  api e2e: ✅ (8).

### EVAL — 2026-11-30 — Mage Knight: all expansions + Volkare automas
- Content: 4 expansions declared (Lost Legion 130704, Krang 144763, Shades of Tezla 176130, Apocalypse Dragon 416403);
  4 Heroes; 3 expansion setup steps; 16 scenario modules (en + fr/de/es); 2 Volkare module automas; 7 play aids; 3 score
  categories; 4 rules chapters × 4 languages.
- API run: game loads with no WARN/ERROR; 79 rule sections per language; search "Volkare" hits in en/fr/de/es; solo
  Volkare's Return setup has no Dummy step and grafts its 4 module steps; 4-player Life and Death setup OK;
  `automa/deck?module=volkares-return&lang=es` returns the translated deck (flip 1, no reshuffle, repeat); unknown
  module → 400.
- Specs: flip-deck spec now 15 tests (no counters / repeat / no reshuffle / module automa served and translated).
- Browser (headless Chrome over CDP, Solo tab in fr, on the running dev server): the opponent select lists the Dummy and
  both Volkare automas; Volkare's Return starts with 35 cards, a flipped "Action bleue" shows its effect text.
- pnpm build: ✅ · pnpm test: ✅ (166, 15 files) · pnpm check: ✅ (0 errors / 0 warnings) · api lint: ✅ (0 warnings) ·
  api e2e: ✅ (8).
- Not checked: the Play page picking the Volkare automa after a real setup draw (covered by the `automas` logic only).

### EVAL — 2026-11-30 — Robinson Crusoe: Adventures on the Cursed Island (new game)
- Content: base game (7 scenarios of the 2nd-edition rulebook, 5 as setup modules) + Voyage of the Beagle (5 scenarios,
  4 modules), Mystery Tales (5 campaign + 2 stand-alone scenarios) and The Book of Adventures (generic scenario item);
  5 characters; 23 setup steps; 15 play aids; 7 Beagle KP score categories; 8 rules chapters × 4 languages; cover.jpg
  (600 px, 140 KB).
- API run: game loads with no WARN/ERROR in en/fr/de/es; rule search hits ("hunt" en, "Vendredi" fr); cover 200
  image/jpeg; setups checked: solo Volcano Island (module after `island`, Friday + Dog), 4p Beagle 3 (2 module steps,
  Darwin, crewmen, Missionary drawable), 2p Belly of the Beast (Mystery Tales + Local Guide steps, no base characters);
  a Beagle scenario without the expansion is refused.
- pnpm build: ✅ · pnpm test: ✅ (166, 15 files) · pnpm check: ✅ (0 errors / 0 warnings). No API code touched (no e2e).
- Not checked: game pages in a browser.
