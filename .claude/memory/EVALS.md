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

## 2026-11-30 — Default dev ports changed

- Change: API 3000 → 3310, web dev 5173 → 5310 (`strictPort`), web preview → 4310, Postgres host port 5432 → 5442
  (docker-compose, `.env.example`, drizzle config fallback), docs updated.
- pnpm build: ✅ · pnpm test: ✅ (166, 15 files) · pnpm check: ✅ (0 errors / 0 warnings) · api e2e: ✅ (8).
- Not checked: `pnpm dev` started in a browser; existing Postgres volume needs `docker compose up -d` again to rebind.

## 2026-11-30 — Library: merged games list

- Change: home page shows one alphabetical list mixing supported games and BGG collection games, with an
  All / My collection / Supported filter; collection-only games link to BGG and say they have no rules/setup yet.
  i18n keys `library.supported|others|othersHint` replaced by `library.games|filter.*|inCollection|notSupported|empty`
  (en/fr/de/es).
- pnpm build: ✅ · pnpm test: ✅ (176, 15 files) · pnpm check: ❌ 4 errors, all in `routes/pick/+page.svelte`
  (`maxDuration` / `pick.*` keys), already failing before this change (in-progress picker work), none in the home page.
  No API code touched (no e2e).
- Browser: list without username (14 supported games), owned toggle + "My collection" filter on a test user (reverted).
- Not checked: collection-only cards (needs a real BGG sync; BGG not reachable here).

### EVAL — 2026-11-30 — picker search criteria (ADR-014)
- pnpm build: ✅ · pnpm test: ✅ (176, 15 files) · pnpm check: ✅ (0 errors / 0 warnings) · api e2e: ✅ (11) ·
  api lint: ✅
- New specs: `eligible` per criterion, `pickOptions`, `PickerService.pick` (match / no match), `BggClient.parse`
  (rating, play times, "N/A"), `parseThings` (weight, families, mechanics, weight 0), `fetchThings` (45 ids → 20/20/5);
  e2e: no match, 400 on inverted time/weight bounds, options route.
- Dev DB: `drizzle-kit push` added 6 nullable columns to `bgg_items` (103 rows kept).
- Manual check (`pnpm dev`, web :5310, API :3310, French UI): synced `frisoty` from the picker (66 games: 63 with
  weight, 21 rated, 192 families / 105 mechanics offered); players 2 + rating ≥ 7 + weight ≤ 3 + "Hand Management" →
  4 matches and a drawn game with weight/rating shown; cookie `ubc-pick` written; reload restored every criterion,
  the advanced section and the ticked box; rating 10 + weight ≤ 1 → "no game matches" message; unticking cleared the
  cookie and a reload showed defaults. No console errors.
- Not checked: en/de/es UI rendering in the browser (keys type-checked), narrow mobile layout.
- Found: BLK-015 (HTML entities in BGG names, pre-existing).

## 2026-11-30 — Re-check after merged library list + picker page

- Full run with both changes in the tree: pnpm build ✅ · pnpm test ✅ (176) · pnpm check ✅ (0 errors / 0 warnings)
  · api e2e ✅ (11).

### EVAL — 2026-11-30 — library list search + picker accordion
- pnpm build: ✅ · pnpm test: ✅ (176, 15 files) · pnpm check: ✅ (0 errors / 0 warnings) · api e2e: ✅ (11)
- Manual check (French UI, `frisoty`): library page shows a closed "À quoi on joue ?" accordion; opened, the full
  criteria form draws a game (66 candidates with no filter); list search "ÉON" (case/accent-insensitive) → 1 game
  (Aeon's End), "zzzz" → "Aucun jeu ne correspond à « zzzz »"; `/pick` still shows the same form via `PickerPanel`.
- Not checked: en/de/es rendering, narrow mobile layout.

### EVAL — 2026-11-30 — BLK-015 HTML entities in BGG names
- pnpm build: ✅ · pnpm test: ✅ (177, 15 files) · pnpm check: ✅ · api e2e: ✅ (11) · api lint: ✅
- Manual check: resynced `frisoty` on the dev API → 0 item names and 0 family/mechanic names with entities left
  (15 names had them before); library page shows "Aeon's End".

### EVAL — 2026-11-30 — library advanced search + "Pick for me"
- pnpm build: ✅ · pnpm test: ✅ (177, 15 files) · pnpm check: ✅ (0 errors / 0 warnings) · api e2e: ✅ (11) · api lint: ✅
- Manual check (French UI, `frisoty`): "À quoi on joue ?" accordion filters the list (players = 1 → 73 → 51 games),
  "Réinitialiser les critères" shows when a criterion is set; "🎲 Choisis pour moi" highlights a random visible game,
  scrolls to it and shows a banner; `/pick` still renders the form and draw button.
- Not checked: en/de/es rendering, narrow mobile layout.

### EVAL — 2026-11-30 — `bgg_items` as listing source (ADR-016)
- pnpm build: ✅ · pnpm test: ✅ (187, 17 files) · pnpm check: ✅ (0 errors / 0 warnings) · api e2e: ✅ (11) · api lint: ✅
- Local Postgres: old `bgg_items` dropped (103 rows), `drizzle-kit push --force` applied. `POST /api/games/reload` →
  14 catalogue rows (complexity, age, solo, credits, expansions), 94 tag links, 4 translations each (Catan → "Catane").
  `POST /api/library/frisoty/sync` → 103 owned items, 110 rows in `bgg_items` (7 BGG games linked to catalogue rows),
  105 mechanics; listing in French shows translated catalogue names and owned expansions.
- Manual check (French UI): advanced filters show complexity levels (Léger / Intermédiaire / Expert), 38 translated
  tags and 105 mechanics; "Complexité max. = Léger" + "Coopératif" → 5 games.
- Not checked: en/de/es rendering, picker result card, a cold API start with an empty database.

### EVAL — 2026-11-30 — criteria panel in the search bar, simplified form
- pnpm build: ✅ · pnpm test: ✅ (187, 17 files) · pnpm check: ✅ (0 errors / 0 warnings) · api e2e: ✅ (11) · api lint: ✅
- Manual check (French UI, `frisoty`): "▸ À quoi on joue ?" button sits between the search field and "Choisis pour
  moi"; it opens a panel with players, min/max time, complexity (one level), tag, mechanic; complexity "Léger" →
  73 → 27 games.
- Not checked: en/de/es rendering, narrow mobile layout, saved-cookie reload.

### EVAL — 2026-11-30 — criteria cookie removed
- pnpm build: ✅ · pnpm test: ✅ (187, 17 files) · pnpm check: ✅ (0 errors / 0 warnings) · api e2e: not run (API untouched)
- Manual check (French UI): the criteria panel no longer shows the "save in cookie" checkbox; fields unchanged.

### EVAL — 2026-11-30 — game search page and My library page
- pnpm build: ✅ · pnpm test: ✅ (187, 17 files) · pnpm check: ✅ (0 errors / 0 warnings) · api e2e: not run (API untouched)
- Manual check (French UI, `frisoty`): `/` "Tous les jeux" lists 73 games (18 not owned, "Je le possède" unticked),
  no username form, filters Tous / Ma collection / Pris en charge; `/library` "Ma bibliothèque" lists the 66 owned
  games with the username/sync form, filters Tous / Pris en charge. Nav shows both links; no console errors.
- Not checked: en/de/es rendering, no-username state on both pages, empty-collection message.

### EVAL — 2026-11-30 — sort options on the game lists
- pnpm build: ✅ · pnpm test: ✅ (187, 17 files) · pnpm check: ✅ (0 errors / 0 warnings) · api e2e: not run (API untouched)
- Manual check (French UI, `/`): "Trier par" select (Nom / Année / Joueurs / Durée / Complexité) + ↑/↓ toggle;
  by name A→Z, by duration 10 min first, reversed 1000 min first; choice saved in `localStorage` (`ubc:gameSort`).
- Not checked: `/library` page (same component), en/de/es rendering, year and complexity orders by eye.

### EVAL — 2026-11-30 — page for every game (unsupported ones included)
- pnpm build: ✅ · pnpm test: ✅ (189, 17 files) · pnpm check: ✅ (0 errors / 0 warnings) · api e2e: ✅ (12) · api lint: ✅
- Manual check (French UI): unsupported games in `/library` link to `/bgg/<id>`; `/bgg/283317` shows thumbnail, kind,
  "not supported" notice, year/players/duration/complexity, tags, BGG mechanics and a BGG link; `/bgg/230802`
  (Azul, supported) redirects to `/games/azul-2017`; unknown id → API 404 `bggItemNotFound`.
- Not checked: en/de/es rendering, expansion pages, mobile width.

### EVAL — 2026-11-30 — complexity badge in the game listing
- pnpm build: ✅ · pnpm test: ✅ (189, 17 files) · pnpm check: ✅ (0 errors / 0 warnings) · API untouched (no e2e run)
- Manual check (French UI, `/`): each card with a known complexity shows ●○○/●●○/●●● (green/amber/red) + label
  ("Intermédiaire", "Expert"); games without a weight show nothing.
- Not checked: en/de/es rendering, `/library` page (same component).

### EVAL — 2026-11-30 — table `bgg_items` renamed `games`
- pnpm build: ✅ · pnpm test: ✅ (189, 17 files) · pnpm check: ✅ · api lint: ✅ · api e2e: ✅ (12)
- Local Postgres: `ALTER TABLE bgg_items RENAME TO games` + constraints/sequence renamed to `games_*` by hand
  (push wanted to re-add `games_bgg_id_unique` and offered to truncate); `drizzle-kit push` → no changes; 110 rows kept.
  API: `/api/bgg/items/230802` → 200 (Azul), `POST /api/games/reload` → 201, no server errors. `library_items` was
  already empty (no synced user), so the library listing was not checked with data.

### EVAL — 2026-11-30 — BGG rank on `games`, default sort by rank
- pnpm build: ✅ · pnpm test: ✅ (191, 17 files) · pnpm check: ✅ (0 errors) · api lint: ✅ · api e2e: ✅ (12)
- New specs: collection rank parsing (overall `subtype` rank, "Not Ranked" → undefined), `bggRecord`/`catalogRecord`
  rank handling, library listing sorted by rank (unranked last, by name).
- `drizzle-kit push` on local Postgres: ✅ (`games.bgg_rank integer` added, no prompt). Not checked: UI in the browser, real BGG sync.

### EVAL — 2026-11-30 — BGG game import form
- pnpm build: ✅ · pnpm test: ✅ (203, 18 files) · pnpm check: ✅ (0 errors / 0 warnings) · api lint: ✅ · api e2e: ✅ (13)
- New specs: `BggClient.parseItem` / `fetchItemXml`, `BggImportService` (steps, row update, reuse, errors, expiry),
  `parseBggId`, e2e import → `/api/bgg/items/:id`.
- Manual check (French UI, real BGG, running API): `/import` with `https://boardgamegeek.com/boardgame/295947/cascadia`
  → progress bar through the steps, "« Cascadia » est maintenant disponible", `/games/295947` shows year, players,
  time, rank #63, complexity, tags, mechanics. Unknown id 999999999 → failed on "fetching", "Jeu BGG inconnu".
- Not checked: en/de/es rendering, mobile width, an expansion id, a catalogue game id (redirect to `/games/<slug>`).

### EVAL — 2026-11-30 — BGG games listed in the game search
- pnpm build: ✅ · pnpm test: ✅ (204, 18 files) · pnpm check: ✅ (0 errors) · api lint: ✅ · api e2e: ✅ (13)
- New specs: `LibraryService.bggGames` (catalogue games and expansions left out, rank order), e2e `GET /api/bgg/items`.
- Manual check (French UI, running API): `/` lists the imported Cascadia (cover, rank #63, complexity, link to
  `/games/295947`), without the "in collection" mark; the "Ma collection" filter leaves it out.
- Not checked: Drizzle `listBggGames` against a real Postgres listing with many rows (query only, no schema change).

### EVAL — 2026-11-30 — Game id generated on BGG import (ADR-019)
- pnpm build: ✅ · pnpm test: ✅ (223, 20 files) · pnpm check: ✅ (0 errors) · api lint: ✅ · api e2e: ✅ (13)
- New specs: `bggSlug`, `LibraryService` id on import/sync, kept on re-import, collision suffix, catalogue folder name
  reused, BGG row moved aside by a same-name folder.
- Not checked: Drizzle store against a real Postgres (catalogue detection moved from `slug` to `lang`), no manual UI check.

### EVAL — 2026-11-30 — User accounts (ADR-018)
- pnpm build: ✅ · pnpm test: ✅ (223, 20 files) · pnpm check: ✅ (0 errors) · api lint: ✅ · api e2e: ✅ (15)
- New specs: `AuthService` (link, single use, 15 min expiry, throttle, unsafe `next`, sessions, owner resolution),
  `AccountService` (preferences, claim moves library + plays, merge, username taken, deletion); e2e sign-in → claim →
  `@me` library/plays/picker → 403 on the claimed username → delete account; logout.
- `db:push` on the dev Postgres: additive only (`users`, `login_tokens`, `sessions`).
- Manual check (browser, dev Postgres, link read from the log of a second API on :3311): `/login` form → "link on
  its way"; `/auth/verify` → click → signed in, redirected to `next`; library shows the "link BGG" hint; `/account`
  links `ubc-claim-test` → its anonymous Ark Nova and play appear in the library / history, anonymous
  `GET /api/library/ubc-claim-test` → 403 `ownerClaimed`; language and pick criteria saved and restored after reload;
  sign out → 401; sign in again → same account; delete account → users/sessions/library/plays rows gone.
- Not checked: real SMTP delivery, en/es rendering of the new pages, mobile width.

### EVAL — 2026-11-30 — Listings from the database only, `pnpm db:seed` (ADR-020)
- pnpm build: ✅ · pnpm test: ✅ (226, 20 files) · pnpm check: ✅ (0 errors) · api lint: ✅ · api e2e: ✅ (15)
- New specs: `LibraryService.catalogGames` (unseeded folder not listed, summary from the row equals the files',
  DB data wins, features from files), manual selection of an unseeded game / unknown expansion → 404, in-memory store
  seeded at start-up but not a persistent one.
- Manual: `pnpm db:seed` on the local Docker Postgres → 14 games written; `GET /api/games` on the dev API → 14 games
  with features and covers; seed without `DATABASE_URL` → error message, nothing written.
- Not checked: the web pages in a browser; the seed refusal on a broken game folder (logic only, not run).

### EVAL — 2026-11-30 — Site footer with BGG attribution
- pnpm build: ✅ · pnpm test: ✅ (226, 20 files) · pnpm check: ✅ (0 errors) · API untouched (no e2e run).
- Manual (browser, fr): footer shows "Powered by BGG" badge (link to boardgamegeek.com), data source sentence with
  link to the BGG XML API terms page, trademark / original-summaries notice, copyright line.
- Not checked: the official BGG logo requirements (boardgamegeek.com/using_the_xml_api blocked by a bot check),
  en/de/es rendering, mobile width.

### EVAL — 2026-11-30 — Play history names from the database (ADR-020)
- pnpm build: ✅ · pnpm test: ✅ (227, 20 files) · pnpm check: ✅ (0 errors) · api lint: ✅ · api e2e: ✅ (15)
- New spec: a play is named after its `games` row, not game.yml.
- Not checked: the history page in a browser.

### EVAL — 2026-11-30 — `/games/<id>` links (ADR-020)
- pnpm build: ✅ · pnpm test: ✅ (227) · pnpm check: ✅ · api lint: ✅ · api e2e: ✅ (15)
- Manual (French UI, running dev servers): the game list links Slay the Spire to `/games/slay-the-spire-the-board-game-2024`;
  client navigation and direct load show the BGG page; `/games/ark-nova-2021` 200, `/games/338960` 200, unknown id 404.

### EVAL — 2026-11-30 — Same detail page for every game (ADR-021)
- pnpm build: ✅ · pnpm test: ✅ (227) · pnpm check: ✅ (0 errors, 1 existing warning in GameBrowser) · api e2e: ✅ (15)
- Manual (SSR via curl on the dev servers): `/games/slay-the-spire-the-board-game-2024` 200 with BGG cover, "not supported"
  notice, no tabs nor "New game"; `/games/338960` 200; `/games/ark-nova-2021` 200 with tabs; `/games/342942` → 308
  `/games/ark-nova-2021`; unknown id 404.
- Not checked: client-side navigation in a real browser.

### EVAL — 2026-11-30 — Feature icon tooltips + clickable cover in game listings
- pnpm build: ✅ · pnpm test: ✅ (227) · pnpm check: ✅ (0 errors, 1 existing warning in GameBrowser) · api not touched
- Not checked: hover/focus tooltip rendering in a real browser.

### EVAL — 2026-11-30 — Full BGG data on sync (ADR-022)
- pnpm build: ✅ · pnpm test: ✅ (231) · pnpm check: ✅ (0 errors, 1 existing warning in GameBrowser) · api e2e: ✅ (15) · api lint: ✅
- New tests: `bgg.client.spec.ts` (full `thing` parsing, description cleanup, games + expansions detailed by
  `fetchCollection`), `library.service.spec.ts` (BGG data saved and kept, single item only, BGG minimum age).
- Not checked: a real sync against BGG (needs `BGG_API_TOKEN`), `db:push` on Postgres, the BGG game page in a browser.

### EVAL — 2026-11-30 — tables `bgg_item_*` renamed `games_*`
- pnpm build: ✅ · pnpm test: ✅ (231, 20 files) · pnpm check: ✅ (0 errors, 1 existing warning in GameBrowser.svelte)
  · api lint: ✅ · api e2e: ✅ (15)
- Local Postgres: `ALTER TABLE … RENAME` for the 3 tables + their PK/FK constraints renamed to `games_*` by hand;
  `drizzle-kit push` → no changes detected; rows kept (56 translations, 424 tags, 488 mechanics).

### EVAL — 2026-11-30 — game.yml data read from the database only (ADR-023)
- pnpm build: ✅ · pnpm test: ✅ (236) · pnpm check: ✅ (0 errors, 2 warnings in GameBrowser.svelte, not touched here) ·
  api e2e: ✅ (15) · api lint: ✅
- New tests: `library.service.spec.ts` (per-locale texts and locales in the seed row, game page from the row only,
  expansion check against the row), `setup.service.spec.ts` (player count and expansions from the row, 404 when not
  seeded). Loader specs now go through `catalogRecord` → `toGameDetail` (`apps/api/test/served.ts`).
- Not checked: `db:push` + `db:seed` on Postgres, the game pages in a browser.

### EVAL — 2026-11-30 — Play and log games the app does not support
- pnpm build: ✅ · pnpm test: ✅ (237) · pnpm check: ✅ (0 errors, 2 existing warnings in GameBrowser.svelte) ·
  api e2e: ✅ (15) · api lint: ✅
- New tests: `plays.service.spec.ts` (play of a BGG-only game: named from the database in add/list/stats, expansions
  refused, unknown id → `gameNotFound`), e2e import test extended (POST + GET plays of the imported game).
- Not checked: the BGG-only game flow in a browser (new game → timer → end → log the play).
- Browser check (Playwright, dev servers, game `slay-the-spire-the-board-game-2024`): `/games/338960` → redirected to
  the game id; Overview + History tabs; New game → players → timer directly (no setup, no rule search); End → Log the
  play → form prefilled (players, 1 min); save → stats + play listed, session cleared, header back to "New game"
  (after the BLK-018 fix); global history names the game. Remaining 404s/401: layout probing `/api/games/<id>` before
  the BGG fallback and anonymous `/api/me` (expected). Rerun after fix: build ✅ · tests ✅ (240) · check ✅.

### EVAL — 2026-11-30 — Expansions as a relation (ADR-024)
- pnpm build: ✅ · pnpm test: ✅ (245) · pnpm check: ✅ (0 errors, 2 existing warnings in GameBrowser.svelte) ·
  api e2e: ✅ (15) · api lint: ✅
- New tests: `library.service.spec.ts` (`catalogExpansionRecord`, links by expansion id, rows reused by the next
  seed and deleted once gone from game.yml, BGG row reused and owned with the game, names kept by a BGG sync).
- Postgres: `db:push` ✅ (columns `games.expansions` / `games_translations.expansion_names` dropped, `games_expansions`
  added) · `db:seed` ✅ twice: 27 links to 27 expansion rows, unchanged by the second seed (rows reused); Arnak's 3
  expansions reuse their BGG rows (slug, BGG id) with their French names.
- Not checked: the Expansions section in a browser.

### EVAL — 2026-11-30 — Expansion pages without game, linked to the base game
- pnpm build: ✅ · pnpm test: ✅ (245, assertions added to `library.service.spec.ts` and `plays.service.spec.ts`) ·
  pnpm check: ✅ (0 errors, 2 existing warnings) · api e2e: ✅ (15) · api lint: ✅
- Dev servers on Postgres: `GET /api/bgg/items/341254` → `baseGames: [{ id: lost-ruins-of-arnak-2020 }]`;
  `POST /api/plays` for the expansion → 404; SSR page shows "Jeu de base : …" and the notice, no play/history link.
- Not checked: the client-side 404 of `/play` and `/history` on an expansion (ssr off) in a browser.

### EVAL — 2026-11-30 — BGG rank on supported game cards (BLK-019)
- pnpm build: ✅ · pnpm test: ✅ (245) · pnpm check: ✅ (0 errors, 2 existing warnings in GameBrowser.svelte) ·
  api e2e: n/a (web only)
- Not checked: the game list in a browser.

### EVAL — 2026-11-30 — BGG data in columns instead of `games.bgg_details` (ADR-025)
- pnpm build: ✅ · pnpm test: ✅ (245) · pnpm check: ✅ (0 errors, 2 existing warnings in GameBrowser.svelte) ·
  api e2e: ✅ (15) · api lint: ✅
- Throwaway database (`ubc_scratch`, `drizzle-kit push`, then dropped): `DrizzleLibraryStore` round trip ✅ — BGG
  game details read back equal, game without BGG data → no `bgg`, catalogue game keeps its game.yml description /
  designers / age with its BGG categories and ratings, re-save replaces the category links.
- Dev database: `bgg_details` dropped by hand (drizzle-kit push asks an interactive rename question otherwise), then
  `db:push` ✅; `db:import-bgg` of the 214 BGG ids ✅ (214/214): BGG data on 214 rows, 820 category and 1722 family
  links; `GET /api/bgg/items/<Slay the Spire>` returns the full `bgg` object (description, credits, ratings…).

### EVAL — 2026-12-01 — Melodice link per game, fallback URL, button on the play page (ADR-026)
- pnpm build: ✅ · pnpm test: ✅ (245) · pnpm check: ✅ (0 errors, 2 existing warnings in GameBrowser.svelte) ·
  api e2e: ✅ (15) · api lint: ✅
- Not checked: `db:push` on the dev database (drops `games_translations.melodice_url`, waiting for approval), the
  play page in a browser.

### EVAL — 2026-12-01 — Global game search (Ctrl+K / Cmd+K)
- pnpm build: ✅ · pnpm test: ✅ (245) · pnpm check: ✅ (0 errors, 2 existing warnings in GameBrowser.svelte).
  API not touched, e2e not run.
- Not checked: the dialog in a real browser (shortcut, keyboard navigation, navigation to the game page).

### EVAL — 2026-12-01 — Global search covers every game
- The search merges the catalogue with the BGG-known games (`GET /api/bgg/items`, deduplicated by slug / BGG id),
  expansions included; supported games rank first on ties.
- pnpm build: ✅ · pnpm test: ✅ (245) · pnpm check: ✅ (0 errors, 2 existing warnings). API not touched.
- Not checked: in a real browser.

### EVAL — 2026-12-01 — Autocomplete in the game listings
- `lib/game-search.ts` (fold, matchRank, suggest, suggestion builders) and `GameSuggestions.svelte` (listbox) shared
  by the global search and the search box of `GameBrowser` (game search page and My library).
- pnpm build: ✅ · pnpm test: ✅ (245) · pnpm check: ✅ (0 errors, 2 existing warnings). API not touched.
- Not checked: in a real browser.

### EVAL — 2026-12-01 — Popularity score (ADR-027)
- New `popularity.service.spec.ts` (weights, week/month/all windows with injected `now`, window edges, dedupe, store
  errors swallowed, compaction leaves every score identical, `keepDays < 30` rejected); `library.service.spec.ts`
  (`setManual` records once, `syncBgg` records only newly owned games, expansions ignored); `plays.service.spec.ts`
  (`add` records a play); e2e: view 204 / 400 on bad id, view + library add + play → week score +9, bad period 400.
- pnpm build: ✅ · pnpm test: ✅ (257, was 245) · pnpm check: ✅ (0 errors, 2 existing warnings in
  GameBrowser.svelte) · pnpm --filter api test:e2e: ✅ (16) · pnpm --filter api lint: ✅.
- `node dist/compact-popularity.js --keep-days 10` exits 1 with the minimum message (argument check only).
- `pnpm db:push` on the dev database: ✅ `game_events` (indexes on `created_at`, `game_id`) and `game_event_totals`
  (PK `game_id, kind`) created, checked with `\d` in psql.
- Not checked: `pnpm db:compact-popularity` against PostgreSQL (DrizzlePopularityStore untested on a real database),
  the sort and the page view in a real browser.

### EVAL — 2026-12-01 — game images from the database only (ADR-028)
- pnpm build: ✅
- pnpm test: ✅ (246 tests; `cover.spec.ts` removed with the feature)
- pnpm check: ✅ (0 errors, 2 warnings: unused `fieldset` / `.hint` selectors in `GameBrowser.svelte`, not touched)
- pnpm --filter api lint: ✅
- pnpm --filter api test:e2e: ✅ (16)
- Manual check: none in a browser; dev database not migrated (`db:push` pending).

### EVAL — 2026-12-01 — New game: Pandemic Legacy: Season 1 (`pandemic-legacy-season-1-2015`)
- API load (in-memory, port 3999): listed; `GET /api/games/<slug>?lang=en|fr|de|es` ✅ (14 setup steps, 4 turn steps,
  16 actions, 6 rule chapters per language); rule search ✅ in en/fr/de/es; no WARN/ERROR for the slug in the logs.
- `POST /setup` with 2 / 3 / 4 players: only `hands-2` / `hands-3` / `hands-4` shown, one character drawn per player ✅.
- Translation ids checked against the English files (fr/de/es): no missing or unknown ids.
- pnpm build: ✅ · pnpm test: ✅ (246) · pnpm check: ✅ (0 errors, 2 existing warnings in GameBrowser.svelte).
  API code not touched (no e2e run).
- Not checked: pages in a real browser; `pnpm db:seed` on the PostgreSQL dev database.

### EVAL — 2026-12-01 — Game sheet: description clamped to 3 lines + "Read more" modal
- pnpm build: ✅ · pnpm test: ✅ (246) · pnpm check: ✅ (0 errors, 2 existing warnings in GameBrowser.svelte).
  API not touched (no e2e run).
- Browser (`/games/ark-nova-2021`, fr): description clamped to 3 lines, "Lire la suite" shown; click opens the modal
  with the full text; Escape closes it ✅.
- Not checked: a game with a short description (button should stay hidden, overflow is measured).

### EVAL — 2026-12-01 — Seed fix: expansion row with the fallback slug reused (BLK-020 / LRN-021)
- New test in `library.service.spec.ts` failed before the fix (two rows with `mist-merchants-2020-lighthouses`),
  passes after.
- pnpm build: ✅ · pnpm test: ✅ (247, was 246) · pnpm check: ✅ (0 errors, 2 existing warnings) ·
  pnpm --filter api test:e2e: ✅ (16) · pnpm --filter api lint: ✅.
- Not checked: `pnpm db:seed` on the dev database (to be re-run by the developer).

### EVAL — 2026-12-01 — Infinite scroll in the game listings (ADR-029)
- pnpm build: ✅ · pnpm test: ✅ (247) · pnpm check: ✅ (0 errors, 2 existing warnings). API not touched (no e2e run).
- Browser (`/`, fr, 161 games): 24 cards on load, scrolling loads 48 → 72 → … → 161 then the sentinel disappears;
  a search resets to 24 ("24 jeux affichés sur 133"); "Choisis pour moi" renders up to the picked game and scrolls to it ✅.
- Not checked: `/library` in the browser (same component), mobile viewport.

### EVAL — 2026-12-01 — Missing games/ games inserted at start-up (ADR-030)
- pnpm build: ✅ · pnpm test: ✅ (248) · pnpm check: ✅ (0 errors, 2 existing warnings) · api test:e2e: ✅ (16) · api lint: ✅.
- New unit test: persistent store gets the games at start-up, an edited row is kept on reload, a new folder is inserted.
- Not checked: start-up against a real PostgreSQL database.

### EVAL — 2026-12-01 — Expansion bggIds aligned with the database
- Compared every game.yml `expansions` with `games_expansions` in the local PostgreSQL: all ids matched except
  dune-imperium-uprising-2023 (no bggId) → set to 342031 / 367466 / 426129 from the synced Dune: Imperium rows.
- Spirit Island expansions: no row in the database, left null.
- pnpm build: ✅ · pnpm test: ✅ (248) · pnpm check: ✅ · api test:e2e: ✅ (16).

### EVAL — 2026-12-01 — Expansions identified by slug (ADR-031)
- pnpm build: ✅ · pnpm test: ✅ (249) · pnpm check: ✅ (0 errors, 2 pre-existing warnings) · api test:e2e: ✅ (16) ·
  api lint: ✅.
- Every `games/` folder loads in memory mode (no "ignoré" error at start-up).
- Local PostgreSQL: no `manual.expansions` nor `plays.expansions` stored, so no data rewrite needed.
- Not checked: `db:push` (drops `games_expansions.key`) + `pnpm db:seed` against the local database.

### EVAL — 2026-12-01 — FlipToons added (fliptoons-2025)
- API in memory mode: game listed; `?lang=en|fr|de|es` OK (rules served in each language); rule search OK in en/fr;
  no WARN/ERROR for the slug in the logs.
- `POST /setup`: 3 players without expansions → base steps only; solo → solo steps + difficulty draw; 6 players with
  the 3 expansions → Season 2 / Big Button / Big Button 2 steps and reset-card draw.
- pnpm build: ✅ · pnpm test: ✅ (249) · pnpm check: ✅ (0 errors, 2 pre-existing warnings in GameBrowser.svelte).
  No API code touched, e2e not run.

### EVAL — 2026-12-01 — Expansions on BGG-only game pages
- New specs: BGG parsing (outbound expansion links only), `LibraryService.item` (saved vs unknown expansions).
- pnpm build: ✅ · pnpm test: ✅ (251) · pnpm check: ✅ (0 errors, 2 pre-existing warnings) · api e2e: ✅ (16) ·
  api lint: ✅. Not checked: the Drizzle store against PostgreSQL (`db:push` not run), the page in a browser.

### EVAL — 2026-12-01 — Base games of BGG expansions
- New specs: BGG parsing (inbound links → `baseGames`), `LibraryService.item` (expansion imported before / after its
  base game, base game never saved, expansion saved without BGG base games).
- pnpm build: ✅ · pnpm test: ✅ (253) · pnpm check: ✅ (0 errors, 2 pre-existing warnings) · api e2e: ✅ (16) ·
  api lint: ✅. Not checked: the Drizzle store against PostgreSQL (`db:push` not run), the page in a browser.

### EVAL — 2026-12-01 — Expansions from `games_expansions` only (ADR-034)
- pnpm build: ✅ · pnpm test: ✅ (250) · pnpm check: ✅ (0 errors, 2 pre-existing warnings) · api e2e: ✅ (16) ·
  api lint: ✅. PostgreSQL: both `games_bgg_*` tables dropped (0 rows), `db:push` → no changes.
- Dev API on Postgres: `GET /api/bgg/items/dune-imperium-2020?lang=fr` → 3 expansions (Ix, Immortalité, Bloodlines);
  Rise of Ix `baseGames` → Dune: Imperium + Uprising. Web page of dune-imperium-2020 shows the Extensions card.

### EVAL — 2026-12-01 — Expansion links made at the BGG sync of the expansion
- New specs: BGG parsing (inbound links → `baseGameIds`, expansions only), `LibraryService` (expansion and base game
  in one sync, catalogue game left out, no duplicate on resync; base game saved after the expansion → linked by the
  next expansion sync only).
- pnpm build: ✅ · pnpm test: ✅ (253) · pnpm check: ✅ (0 errors, 2 pre-existing warnings) · api e2e: ✅ (16) ·
  api lint: ✅. Not checked: `DrizzleLibraryStore.linkExpansions` against PostgreSQL, the pages in a browser.

### EVAL — 2026-12-01 — Game relations (ADR-036)
- New specs: game.yml `relations` schema (slug / bggId, invalid type and id rejected), BGG `boardgameimplementation`
  parsing (inbound = reimplements), `LibraryService` (game.yml relations both ways, removed on reseed, unknown target
  skipped; BGG re-editions linked whichever side is saved last or in one sync; a game.yml relation wins over BGG).
- BGG check: `thing?id=224517` (Brass: Birmingham) → Lancashire `inbound="true"`, Pittsburgh without → direction
  confirmed.
- pnpm build: ✅ · pnpm test: ✅ (261) · pnpm check: ✅ (0 errors, 2 pre-existing warnings) · api e2e: ✅ (16) ·
  api lint: ✅. Not checked: `DrizzleLibraryStore` relation methods against PostgreSQL (`db:push` not run), the page in
  a browser. Pre-existing: `library.service.spec.ts` line ~451 `baseGameIds` on `Partial<LibraryItem>` fails `tsc`
  on specs (vitest does not type-check).

### EVAL — 2026-12-01 — Expansion links in `games_relations` (ADR-037)
- New spec: an expansion link is never replaced by a game.yml or BGG relation (memory store).
- pnpm build: ✅ · pnpm test: ✅ (262) · pnpm check: ✅ (0 errors, 2 pre-existing warnings) · api e2e: ✅ (16) ·
  api lint: ✅.
- PostgreSQL, scratch database (schema pushed, dropped after): `DrizzleLibraryStore` + `LibraryService` scenarios —
  catalogue expansion, BGG expansions in sync order, base games, game.yml sequel both ways, BGG re-editions both ways,
  resync/reseed without duplicates, relation on an expansion pair ignored, removed relation and orphan expansion
  deleted → all passed.
- Migration SQL on a dump of the dev database (scratch copy, dropped after): 34 links saved → push → 34 restored
  (30 catalog, 4 bgg), `games_expansions` and `migration_backup` gone; Dune: Imperium still has 3 expansions, Rise of
  Ix both base games. The dev database itself is untouched.

### EVAL — 2026-12-01 — Dev database migrated to `games_relations` expansions (ADR-037)
- Rehearsed on a fresh dump first (the dev database already had the ADR-036 `games_relations`, empty): push =
  `ADD VALUE 'expansion'`, `DROP TABLE games_expansions`, `ADD COLUMN position` → 34 links restored.
- Dev database: before (34 saved) → `drizzle-kit push` → after: 34 expansion links (30 catalog, 4 bgg),
  `games_expansions` and `migration_backup` gone, a second push reports no changes. Dune: Imperium: 3 expansions,
  Rise of Ix: both base games; 8 catalogue games with expansions as before.

### EVAL — 2026-12-01 — Admin role and relations from the game page (ADR-038)
- New specs: `AuthService` (ADMIN_EMAILS → admin at sign-in, also for an existing account; `requireAdmin` 401/403),
  `LibraryService.addRelation` (both ways, replaces the pair's relation, kept over a reseed; unknown game, itself,
  expansion pair refused), e2e `POST /api/games/:id/relations` (401, 403, 400, 404, 409, 201 + both game pages).
- pnpm build: ✅ · pnpm test: ✅ (265) · pnpm check: ✅ (0 errors, 2 pre-existing warnings) · api e2e: ✅ (17) ·
  api lint: ✅.
- PostgreSQL, scratch database (schema pushed, dropped after): the admin relation specs + the existing relation /
  expansion-link specs run against `DrizzleLibraryStore` → passed; `DrizzleAuthStore` role round trip → passed.
- Browser (in-memory API, ADMIN_EMAILS=admin@example.org, web dev server): signed in as admin, Catan page → "+" →
  autocomplete "dune" → Dune: Imperium – Uprising, "the chosen game is a sequel to this game" → shown under
  "Sequels", and Catan shown on the Dune page; signed out: list shown, no "+" button.
- Not done: `db:push` on the dev database.


### 2026-12-01 — BGG import restricted to admins (ADR-039)
- e2e import spec now covers 401 (signed out), 403 `adminOnly` (player) on start and status, then the admin flow;
  e2e `signIn` helper shared by the suite and cached per email (a second magic link for the same email failed).
- pnpm build: ✅ · pnpm test: ✅ (265) · pnpm check: ✅ (0 errors, 2 pre-existing warnings) · api e2e: ✅ (17) ·
  api lint: ✅.
- Not done: manual browser check of the hidden nav link / admin-only message.

### 2026-12-01 — Form controls share one height, custom select chevron
- Buttons, inputs and selects all measure 40.4px in the browser (game list heading, toolbar, sort bar);
  select chevron now drawn with 0.75rem of right padding instead of the native arrow.
- pnpm build: ✅ · pnpm test: ✅ (265) · pnpm check: ✅ (0 errors, 2 pre-existing warnings). API not touched.

### 2026-12-01 — Game added: Slay the Spire: The Board Game (`slay-the-spire-the-board-game-2024`)
- API load check (in-memory, `GAMES_WATCH=false`): listed; detail OK in en/fr/de/es (localized names, `locales`
  en/fr/de/es, features rules/setup/playAids); rule search hits in each language (poison / gift / veneno);
  `POST /setup` draws one hero per player, `solo` step only at 1 player, German texts with `?lang=de`; Spanish play
  aids present. No WARN/ERROR for the game in the API log.
- pnpm build: ✅ · pnpm test: ✅ (265) · pnpm check: ✅ (0 errors, 2 pre-existing warnings). API code not touched
  (no e2e run).
- Not done: manual look at the game pages in the browser.

### 2026-12-01 — Game added: The Crew: Mission Deep Sea (`the-crew-mission-deep-sea-2021`)
- API load check (in-memory, `GAMES_WATCH=false`): listed; detail OK in en/fr/de/es (official localized names);
  rule search hits in en (sonar) and de (Tiefenrausch); `POST /setup` gives the Tonoja steps (`tonoja-rows`,
  `deal-two`) at 2 players and the normal `deal` at 3+; score category `attempts` (lowestWins) and 8 play actions
  translated. No WARN/ERROR for the game once the explicit relation to BGG 284083 (not in the catalogue) was removed.
- pnpm build: ✅ · pnpm test: ✅ (265) · pnpm check: ✅ (0 errors, 2 pre-existing warnings). API code not touched
  (no e2e run).
- Not done: manual look at the game pages in the browser.

### 2026-12-01 — Lost Ruins of Arnak solo rival (automa difficulty + tiebreaker, ADR-040)
- pnpm build: ✅ · pnpm test: ✅ (23 files, 286 tests, incl. new `automa-deck.spec.ts`) · pnpm check: ✅ (0 errors,
  2 pre-existing warnings in GameBrowser.svelte) · `pnpm --filter api test:e2e`: ✅ (17) · `pnpm --filter api lint`: ✅.
- Manual (running dev servers, fr): `/games/lost-ruins-of-arnak-2020/solo` shows the "Tuiles rouges" picker (0–5);
  at 2 the deck lists its 2 red tiles, a red card shows the "Rouge" badge and red border and the decision arrow;
  after the 10th tile the next draw reshuffles with the same red tiles. API `GET …/automa/deck?level=2` OK.
- Not done: de/es texts of the rival (the game has no de/es translation file: English shown with the notice).

### 2026-12-01 — `withoutExpansion` conditions, conditional and reshuffle automa cards
- New specs: `apps/api/src/games/conditions.spec.ts` (matches/excludedExpansions with `withoutExpansion`; loader
  accepts it in setup/play/automa, rejects undeclared slugs in setup, play and automa card `when`, rejects `picked`
  on an automa card) and `apps/api/src/automa/automa-deck-conditions.spec.ts` (deck filtered by players/when, default
  1 player, `reshuffle` flag on dealt cards): 21 tests ✅.
- pnpm build: ✅ · pnpm test: ✅ (286) · pnpm check: ✅ (0 errors, 2 pre-existing warnings in GameBrowser.svelte) ·
  api e2e: ✅ (17) · api lint: ✅ (no output).
- Not done: manual browser check of the reshuffle note and of the Play page deck with 2 players (no game uses the
  new fields yet; Dune: Imperium's automa is being written in another session).

### 2026-12-01 — Arnak rival: Twisted Paths purple tiles, Spider / Owl Temple tiles (ADR-040)
- pnpm build: ✅ · pnpm test: ✅ (23 files, 287 tests) · pnpm check: ✅ (0 errors, 2 pre-existing warnings) ·
  `pnpm --filter api test:e2e`: ✅ (17) · `pnpm --filter api lint`: ✅.
- Manual (running dev servers, fr, Solo tab): without Twisted Paths only "Tuiles rouges" (0–5); with it, red and
  purple pickers bounded by each other, "Difficulté : 8" for 2 red + 3 purple; Owl Temple rival deals 11 tiles
  (Temple du Hibou included), purple badge/border, arrows; after the reshuffle the same red/purple actions.
- Not done: Spider Temple rival only checked by the spec (same code path as Owl); de/es texts.

### 2026-12-01 — Arnak rival objectives (automa round draw, ADR-041)
- pnpm build: ✅ · pnpm test: ✅ (24 files, 294 tests, incl. new `round-draw.spec.ts`) · pnpm check: ✅ (0 errors,
  2 pre-existing warnings) · `pnpm --filter api test:e2e`: ✅ (17) · `pnpm --filter api lint`: ✅.
- Manual (running dev servers, fr, Solo tab): "Jouer avec : Objectifs du rival" only with Twisted Paths, "Par manche
  2 3 4"; 3 objectives dealt; "L'automa d'abord" gives 2 points, "Vous d'abord" none, "Remplacer" swaps an open one;
  at the next round (deck run out) 3 new objectives, points kept (2). BLK-025 found and fixed on the way.
- Not done: de/es game texts (UI keys are translated in the 4 languages).

### 2026-12-01 — Dune: Imperium (dune-imperium-2020) added, with Rise of Ix, Immortality, Bloodlines and House Hagal
- API load (PORT=3999, in-memory): game listed; `?lang=en|fr|de|es` OK (72 rule sections each, translated setup /
  aids / score); no WARN/ERROR for the game (no unknown translation ids); rules search `dreadnought` (en) and
  `cuirassé` (fr) hit the Rise of Ix chapter.
- House Hagal deck (ADR-042) vs the rulebooks: solo base 27 cards, two players base 28 (with Reshuffle, flagged);
  all expansions solo 33 / two players 31; Bloodlines alone solo 33 (4 Acquire Tech). Setup with Rise of Ix +
  Bloodlines grafts `tech-module--with-rise-of-ix` and `--kota-odax`, not the Ixian Embassy step.
- pnpm build: ✅ · pnpm test: ✅ (24 files, 294 tests) · pnpm check: ✅ (0 errors, 2 pre-existing warnings in
  GameBrowser.svelte) · `pnpm --filter api test:e2e`: ✅ (17) · `pnpm --filter api lint`: ✅.
- Not done: manual browser check (Solo tab deck, Play page with 2 players and the reshuffle note); de/es board-space
  and card names are not checked against the published German/Spanish editions.

### 2026-12-01 — Dune: Imperium, manual browser check (dev servers, fr)
- `pnpm db:seed` run first: the dev DB row was inserted before the translations existed (page said "not translated").
- Solo tab: 27-card deck, solo Arrakeen card with the Signet Ring; intro/card markdown asterisks found and removed
  (BLK-028).
- Play page, 2 players + Rise of Ix: setup lists the Rise of Ix and 2-player House Hagal steps, an Ix Leader drawn;
  aids show the House Hagal turn and dreadnoughts; board spaces swapped (Dreadnought, Tech Negotiation, Interstellar
  Shipping, Smuggling; no Rally Troops / Hall of Oratory / Secure Contract / Sell Melange). Deck request
  `players=2`, 29 cards; Reshuffle card drawn at turn 19 with its note, next draw a fresh deck (28 left). Console:
  only 401/403 from signed-out `/api/me` and library calls.
- Not done: de/es and the Immortality / Bloodlines paths in the browser (covered by the API checks).
### 2026-12-01 — Automa setup in the game mode step (ADR-043)
- pnpm build: ✅ · pnpm test: ✅ (25 files, 297 tests, incl. new `automa-players.spec.ts`) · pnpm check: ✅ (0 errors,
  2 pre-existing warnings) · `pnpm --filter api test:e2e`: ✅ (17) · `pnpm --filter api lint`: ✅.
- Manual (worktree dev servers on 3311/5311, in-memory storage, fr, *Play* page): Arnak 1 player shows "Jouer avec
  l'automa : Expédition rivale" + red tiles picker; 3 red tiles then "Lancer la partie" → deck started at
  "Difficulté : 3". Dune: block at 1 and 2 players, not at 3; Arnak 2 players: no block. Dune 2 players unticked →
  no automa section in game, `automaSetup.on: false` saved.
- Not done: setup-checklist path (same `create` code) and Twisted Paths options (purple, objectives) only by code reading.

### 2026-12-01 — Automa seats in the player list
- pnpm build: ✅ · pnpm test: ✅ (25 files, 299 tests) · pnpm check: ✅ (0 errors, 2 pre-existing warnings) ·
  `pnpm --filter api test:e2e`: ✅ (17) · `pnpm --filter api lint`: ✅.
- Manual (worktree dev servers 3311/5311, fr): Dune 1 player → "Joueur 1, 🤖 Cortana, 🤖 K-2SO"; 2 players → one robot;
  3 → none; Arnak 1 → one robot, 2 → none. Dune: adding a 2nd human drops to 1 robot, unticking the automa removes
  it, ticking adds a new one; robot moved first/last, Joueur 2's leader follows; setup shows 2 human leader picks;
  game turn order "Joueur 1, Joueur 2, 🤖 Robby" with the Automa panel.

### 2026-12-03 — Add Star Wars: Rebellion (+ Rise of the Empire)
- API load check (port 3999, in-memory, no watch): `star-wars-rebellion-2016` listed; `?lang=en|fr|de|es` all 200 with
  translated name, setup, play aids and rules (58 sections each, `rulesLocale` = requested language); rule search hits
  in all four languages; no WARN/ERROR for the game in the log (a first run caught a YAML error, see LRN-027).
- `POST /setup`: 2 players `start=first-game` → fixed map, no loyalty/units/starting-actions steps; `full-setup` →
  loyalty, base units, starting actions; 3 players + Rise of the Empire `start=rise-of-the-empire` → team roles,
  3-player step, expansion cards, objectives-rote, tactics-rote, mission sets, units-rote. Without the expansion the
  `rise-of-the-empire` item is never drawn (12 seeds).
- pnpm build: ✅ · pnpm test: ✅ (25 files, 299 tests) · pnpm check: ✅ (0 errors, 2 pre-existing warnings in
  `GameBrowser.svelte`). No code touched, so no e2e run.
- Not done: no look at the web pages in a browser (`pnpm dev`).

### 2026-12-03 — Favourites, My library actions and ⋮ game menu
- pnpm build: ✅ · pnpm test: ✅ (25 files, 302 tests) · pnpm check: ✅ (0 errors, 2 pre-existing warnings in
  `GameBrowser.svelte`) · `pnpm --filter api test:e2e`: ✅ (18 tests, new favourites route) · api lint: ✅.
- Browser (worktree on ports 3410/5410, in-memory storage, anonymous BGG username): list ⋮ → add to favourites and to
  My library (badges, "Favorites" filter shows the game); game page ⋮ → favourite toggles to "Remove from favorites";
  Play page ⋮ → "End the game in progress" clears the saved game and returns to the game sheet ("New game" again);
  list ⋮ on a game in progress → badge and saved game gone.
- Not checked: Drizzle store against PostgreSQL (column needs `pnpm db:push`), a signed-in account, a BGG-only game
  in the browser (covered by unit tests).

### 2026-12-04 — Add Twilight Imperium: Fourth Edition
- Game load (API on :3999, in-memory storage): listed; `GET /api/games/twilight-imperium-fourth-edition-2017` OK in
  en/fr/de/es (translated names, 51 rule sections each); rule search OK ("custodians" en, "Gardiens" fr); no WARN/ERROR
  for the game in the logs.
- Setup (`POST /setup`): 4 players base → first-game steps offered; 7 players with Prophecy of Kings + Thunder's Edge →
  first-game item excluded (`maxPlayers: 6`), PoK/TE steps shown; 5 players with Thunder's Edge only → `te-without-pok`
  and `five-player-bonus` shown.
- pnpm build: ✅ · pnpm test: ✅ (25 files, 302 tests) · pnpm check: ✅ (0 errors, 2 pre-existing warnings in
  `GameBrowser.svelte`). No code touched, so no e2e run.
- Not done: no look at the web pages in a browser (`pnpm dev`).

### 2026-12-04 — Audit fixes 1-4 (reload auth, sign-in link IP limit, atomic library lists, lowestWins stats)
- pnpm build: ✅ · pnpm test: ✅ (25 files, 306 tests; the concurrency test fails on the old code) · pnpm check: ✅
  (0 errors, 2 pre-existing warnings in `GameBrowser.svelte`) · `pnpm --filter api test:e2e`: ✅ (19 tests, new reload
  401/403/201 test) · api lint: ✅.
- Not checked: `updateLists` against PostgreSQL (row lock untested, e2e uses in-memory storage); `TRUST_PROXY` behind
  a real reverse proxy; nothing looked at in the browser.

### 2026-12-04 — Audit fixes 5-10 (BGG queue, username claim, cookie decode, stats grouping, hooks.ts, English)
- pnpm build: ✅ · pnpm test: ✅ (25 files, 309 tests; the new BGG queue test fails on the old code) · pnpm check: ✅
  (0 errors, 2 pre-existing warnings in `GameBrowser.svelte`) · `pnpm --filter api test:e2e`: ✅ (19 tests) ·
  api lint: ✅.
- Not checked: real BGG calls (fetch is stubbed in tests); the username-claim race against PostgreSQL's unique index
  (simulated in the unit test); nothing looked at in the browser.

### 2026-12-04 — GitHub Actions CI (`.github/workflows/ci.yml`)
- Ran the CI steps locally on a clean worktree of HEAD: frozen install ✅ · pnpm build ✅ · api lint ✅ ·
  pnpm test ✅ (25 files, 299 tests) · pnpm check ✅ · api e2e ✅ (17 tests).
- The current working tree fails `pnpm build` (unfinished `favorites` field in the library store): CI will go red
  if it is committed as is.
- Not checked: the workflow itself running on GitHub (not pushed).

### 2026-12-04 — Library favourites plumbing + BGG-only manual games (BLK-032)
- pnpm build ✅ · pnpm test ✅ (25 files, 309 tests) · pnpm check ✅ (0 errors, 2 pre-existing CSS warnings) ·
  api e2e ✅ (18 tests) · api lint ✅.
- Docker images (`apps/api/Dockerfile`, `apps/web/Dockerfile`) built from a clean HEAD: API serves `/api/games`
  (in-memory), web SSR 200. Not checked: images against PostgreSQL, Caddy → containers.
- Not checked: `pnpm db:push` on an existing database (new `libraries.favorites` column).

### 2026-12-04 — Favourites route + web toggle
- `PUT /api/library/:username/favorites/:id` (`{ favorite }`), `api().setFavorite`, star toggle on the GameBrowser
  cards (signed-in owner only), `library.favorite` key in en/fr/de/es.
- pnpm build ✅ · pnpm test ✅ (25 files, 309 tests) · pnpm check ✅ (0 errors, 2 pre-existing warnings) ·
  api e2e ✅ (19 tests, new: favourite on/off, 400 bad body, 404 unknown game) · api lint ✅.
- Not checked: the star in a real browser.
- Update: "Favourites" list filter (`library.filter.favorites`, en/fr/de/es): build ✅ · test ✅ (309) · check ✅.
  Not checked in a browser.

## 2026-12-04 — Remove Caddy (ADR-045)
- `pnpm build` OK, `pnpm test` 309/309, `pnpm check` 0 errors (2 pre-existing CSS warnings in GameBrowser), `docker compose config` OK.

## 2026-12-04 — /api relay in SvelteKit (ADR-046)
- `pnpm build` OK, `pnpm test` 309/309, `pnpm check` 0 errors (2 pre-existing warnings).
- Manual, built apps (API in-memory :3399, web :3398): `GET /api/games` 200 JSON, unknown `/api/nope` 404,
  `POST /api/auth/link` 204, `POST /api/auth/verify` 200 with `Set-Cookie: ubc_session` passed through.
- Not checked: Cloud Run itself (not deployed yet), client IP seen by the API behind two Google front ends.

## 2026-12-04 — First GCP deployment (Cloud Run + Neon, ADR-046)
- Project `ultimate-boardgame-companion`, `europe-west1`. Tables pushed to Neon with `pnpm db:push` (OK).
- `ubc-api`: `/api/health` 200, `/api/games` 200. `ubc-web`: `/` 200, `/library` 200, relay `/api/games` 200 JSON,
  `POST /api/auth/link` 204. After BLK-033: 21 games via the web relay (was 10).
- Not checked: a full sign-in in a browser (no SMTP yet: links only in the API logs), client IP seen by the API
  (`TRUST_PROXY=2`).
- Update: SMTP via Resend. `MAIL_FROM` on gmail.com rejected (550, domain not verified); with
  `onboarding@resend.dev` (test sender, delivers only to the Resend account address) `POST /api/auth/link` → 204, no
  error in the API logs. Next: verify an own domain on Resend and switch `MAIL_FROM`.
- Update: full sign-in verified by the user in a browser on the Cloud Run URL (mail received, session cookie OK).
- Update (CD): GCP side created (service account, roles, WIF pool/provider, binding: all commands OK); `ci.yml` parses
  (jobs check + deploy). Not checked: a real run on GitHub (nothing pushed yet).

### 2026-12-05 — Rebase of feat/favorites-library-end-game onto main (conflicts)
- Kept main's library API (atomic `updateLists`, `libraries.favorites` text[]); took the branch's ⋮ `GameActionsMenu`,
  i18n keys and shared `OwnedRequest` / `FavoriteRequest`; branch ADR renumbered ADR-047.
- pnpm build ✅ · pnpm test ✅ (309) · pnpm check ✅ (0 errors, 2 pre-existing warnings) · api e2e ✅ (19) · api lint ✅.
- Not checked: the menu in a real browser.

### 2026-12-05 — New game: War of the Ring: Second Edition (+ Lords, Warriors, Kings)
- API (in-memory, :3999): slug listed; `?lang=en|fr|de|es` all 200 with the localized name; rule search hits in each
  language (`hunt` / `traque` / `Jagd` / `Caza`); no WARN/ERROR for the slug in the log.
- Setup: 2 players without expansions → 14 base steps only; 3 players with all 3 expansions → 24 steps
  (`three-players`, Lords/Warriors/Kings steps, base `guide` / `elven-rings` replaced by their Lords versions).
- pnpm build ✅ · pnpm test ✅ (309) · pnpm check ✅ (0 errors, 2 pre-existing warnings). No API code touched (no e2e).
- Not checked: the game pages in a browser; de/es terminology against the official German/Spanish rulebooks.

### 2026-12-05 — Audit fixes 1–3 (BLK-034): internal API, one instance, popularity views for known games
- `pnpm build`: OK. `pnpm test`: 25 files, 310 tests passed (new: `recordView` only for a `games` row of kind game).
- `pnpm check`: 0 errors, 2 existing warnings (GameBrowser.svelte unused CSS).
- `pnpm --filter api test:e2e`: 19 passed (view route moved to `POST /api/games/:id/view`, unknown id → 404).
- `pnpm --filter api lint`: clean.
- Not verified: the Cloud Run changes (ingress internal, Direct VPC egress, `--max-instances 1`) are docs/CI only, not
  applied to the live services; the `TRUST_PROXY` hop count behind the VPC path is unchecked.

### 2026-12-05 — GCP network settings applied, temporary IP log (BLK-036)
- Live: `ubc-web` on Direct VPC egress (revision 00004), `ubc-api` with ingress internal and max 1 instance
  (revisions 00009/00010). Direct API URLs answer 404; `/api/health` and `/api/games` through the web answer 200.
- Temporary log added; build OK, 310 tests, check 0 errors, 19 e2e, lint clean. `TRUST_PROXY` not checked yet.

### 2026-12-05 — Release v0.0.1
- `pnpm build`: OK. `pnpm test`: 25 files, 310 tests passed. `pnpm check`: 0 errors, 2 existing warnings.
- `pnpm --filter api test:e2e`: 19 passed. No version bump (packages already at 0.0.1); CHANGELOG.md created.

### 2026-12-05 — Release v0.0.2
- `pnpm build`: OK. `pnpm test`: 25 files, 310 tests passed. `pnpm check`: 0 errors, 2 existing warnings. `pnpm --filter api test:e2e`: 19 passed.

### 2026-12-05 — "Request a game" link in global search
- `pnpm build`: OK. `pnpm test`: 25 files, 310 tests passed. `pnpm check`: 0 errors, 2 existing warnings. Not checked in a browser.

### 2026-12-05 — `pnpm dev` watches `packages/shared`
- `pnpm test`: 25 files, 310 tests passed. `pnpm check`: 0 errors, 2 existing warnings. Filter checked: it selects
  shared (`tsc --watch`), api and web. `pnpm build` skipped (a `pnpm dev` was running, see BLK-029); `pnpm dev`
  itself not restarted.

### 2026-12-05 — SEO lot 1 (sitemap, robots, meta/OG, canonical, JSON-LD)
- `pnpm build`: OK. `pnpm test`: 25 files, 310 tests passed. `pnpm check`: 0 errors, 2 existing warnings. API not touched.
- Browser (dev): robots.txt and sitemap.xml (166 URLs) served; game sheet HTML has title, description, canonical, OG,
  JSON-LD; home HTML has the fallback title/description; client side one <title> and one description, following navigation.

### 2026-12-05 — Game added: Terraforming Mars (`terraforming-mars-2016`)
- API load (in-memory, port 3999): listed; `en/fr/de/es` detail OK; no WARN/ERROR for the game (unknown translation
  ids included). Rule search OK in 4 languages (module rules filtered by `modules=`). Setup checked: 3 players + all
  5 expansions + Corporate Era + Hellas (module steps, 5 colony tiles), solo base (no era/first-player/milestones), solo
  + Colonies/Venus/Elysium in fr/de/es (translated steps and pool names).
- `pnpm build`: OK. `pnpm test`: 25 files, 310 tests passed. `pnpm check`: 0 errors, 2 existing warnings. API code not
  touched (no e2e run). Not checked in a browser.

### 2026-12-05 — SEO lot 2 (`?lang=` URLs, hreflang)
- `pnpm build`: OK. `pnpm test`: 25 files, 310 tests passed. `pnpm check`: 0 errors, 2 existing warnings. API not touched.
- Dev server: `?lang=de` overrides an `fr` cookie and resets it; canonical + 5 hreflang links on SSR game sheets and on
  the client-only home (fallback); sitemap 664 URLs; selector rewrites `?lang=` in the URL; no duplicate head tags client side.

### 2026-12-05 — "Powered by BGG" logo in the footer
- `pnpm build`: OK. `pnpm test`: 25 files, 310 tests passed. `pnpm check`: 0 errors, 2 existing warnings. API not touched.
  Not checked in a browser.

### 2026-12-05 — Release v0.0.3
- `pnpm build`: OK. `pnpm test`: 25 files, 310 tests passed. `pnpm check`: 0 errors, 2 existing warnings. `pnpm --filter api test:e2e`: 19 passed.

### 2026-12-05 — Release v0.0.4
- `pnpm build`: OK (also from a clean clone). `pnpm test`: 25 files, 310 tests passed. `pnpm check`: 0 errors, 2 existing warnings. `pnpm --filter api test:e2e`: 19 passed.

### 2026-12-05 — Error pages
- `pnpm build`: OK. `pnpm test`: 25 files, 310 tests passed. `pnpm check`: 0 errors, 2 existing warnings. API not touched.
- Built server with the API unreachable, `accept-language: fr`: `/nope` → 404 "Page introuvable";
  `/games/catan` → 500 "Oups, il y a un bug dans ma botte !". Not checked in a browser; `src/error.html` not triggered.

### 2026-12-05 — BGG sync cooldown
- `pnpm build`: OK. `pnpm test`: 25 files, 311 tests passed. `pnpm check`: 0 errors, 2 existing warnings.
  `pnpm --filter api test:e2e`: 19 passed. `pnpm --filter api lint`: clean. Not checked in a browser.

### 2026-12-05 — Release v0.0.5
- `pnpm build`: OK. `pnpm test`: 25 files, 311 tests passed. `pnpm check`: 0 errors, 2 existing warnings. `pnpm --filter api test:e2e`: 19 passed.

### 2026-12-05 — One library list (ADR-052)
- `pnpm build`: OK. `pnpm test`: 25 files, 312 tests passed. `pnpm check`: 0 errors, 2 existing warnings.
  `pnpm --filter api test:e2e`: 19 passed. `pnpm --filter api lint`: clean.
- SQL migration run on a throwaway database of the local Postgres (fixture: duplicates, slugless row, catalogue and
  non-catalogue expansions): expected result, second run is a no-op. `DrizzleLibraryStore` not run against Postgres
  (the dev database was left untouched); not checked in a browser.

### 2026-12-05 — Mobile header
- `pnpm build`: OK. `pnpm test`: 25 files, 312 tests passed. `pnpm check`: 0 errors, 2 existing warnings. API untouched.
- Browser at 375×812: no horizontal scroll (page was 599px wide before), bottom tab bar fixed, language selector in the
  footer. 1280px: header unchanged. Not checked on a real iPhone (safe-area inset) nor signed in.

### 2026-12-05 — Mobile game list toolbar
- `pnpm build`: OK. `pnpm test`: 25 files, 312 tests passed. `pnpm check`: 0 errors, 2 existing warnings.
- Browser at 375px (fr, de): filters on one scrollable line, search full width, two equal action buttons, sort row
  under a divider; no horizontal page scroll. 1280px: unchanged. Not checked signed in (library page with BGG form).

### 2026-12-05 — Sort direction in the select
- `pnpm build`: OK. `pnpm test`: 25 files, 312 tests passed. `pnpm check`: 0 errors, 2 existing warnings.
- Browser (fr, 375px): 14 options (7 keys × ↑/↓); "Nom ↓" lists Wingspan first and is saved in `mm:gameSort`.

### 2026-12-05 — Fewer sort options
- `pnpm build`: OK. `pnpm test`: 25 files, 312 tests passed. `pnpm check`: 0 errors, 2 existing warnings.
- Browser (fr): options are BGG rank, Popularity, Name ↑/↓, Year ↑/↓; a saved `complexity` sort falls back to BGG rank.

### 2026-12-05 — Setup nav above the mobile tab bar
- `pnpm build`: OK. `pnpm test`: 25 files, 312 tests passed. `pnpm check`: 0 errors, 2 existing warnings.
- Not checked in a browser.

### 2026-12-05 — BLK-041 game menu on phones
- `pnpm build`: OK. `pnpm test`: 312 passed. `pnpm check`: 0 errors, 2 existing warnings.
- Browser 375px: game page popup left 8px / right 248px (was off screen); list card popup untouched (no shift).
  No automated test: the web app has no component test setup.

### 2026-12-05 — "Pick for me" result in a modal
- `pnpm build`: OK. `pnpm test`: 25 files, 312 tests passed. `pnpm check`: 0 errors, 2 existing warnings.
- Browser (fr): modal "Ce soir, on joue à : Brass: Birmingham" with pulsing halo on cover and Set up button;
  re-pick replays the animation; games without cover or app support show name + re-pick/clear only.
- Follow-up: "Clear" removed; "▶ New game" / "▶ Continue game" links to `/games/<id>/play` for every picked game
  with an id (BGG-only games included). Same checks OK; browser: Scythe → `/games/scythe-2016/play`.

### 2026-12-05 — One game in progress per browser + banner
- `pnpm build`: OK. `pnpm test`: 25 files, 312 tests passed. `pnpm check`: 0 errors, 2 existing warnings (GameBrowser).
- Browser (fr): with an Ark Nova session saved, banner "Partie en cours : Ark Nova · Reprendre" on every page;
  starting Azul asks to end Ark Nova — declined keeps it, accepted replaces it; banner hidden on the game's own screen.
  No automated test: the web app has no component test setup.
- Follow-up: game thumbnail (40px) in the banner, saved in the session at start. Build/test/check same results;
  browser: Azul started → banner shows its BGG image.
- Follow-up: banner takes the game's theme colours (`data-game` + its theme.css, flag `hasTheme` saved in the session).
  Build/test/check same results; browser: Azul in progress → banner background rgb(29, 78, 137) on /library.
- Follow-up: "Arrêter" button in the banner (same confirm as the ⋮ menu); game page and GameBrowser refresh their
  "Continue game" state on the session event. Build/test/check same results; browser: Azul ended from the banner →
  confirm shown, session cleared, banner gone, game page button back to "Nouvelle partie" without navigation.

### 2026-12-05 — Pick modal uses the full-size database image
- Modal fetches `GET /api/bgg/items/:id` for the picked game and shows `bgg.image` (thumbnail until it loads / if absent).
- `pnpm build`: OK. `pnpm test`: 312 passed. `pnpm check`: 0 errors, 2 existing warnings.
- Browser (fr): pick → Nemesis, cover = `__original` image 1431×1422 instead of the 200×150 thumbnail.

### 2026-12-05 — Accessibility fixes (static audit)
- Error messages (18) get `role="alert"`; rule search input gets `aria-label`; language options show flag + name;
  base `--accent` #b5562b → #a94f27 (4.49 → 5.07:1 on `--bg`). Game theme colours all already pass AA.
- `pnpm build`: OK. `pnpm test`: 312 passed. `pnpm check`: 0 errors, 2 existing warnings.
- Not checked: browser rendering, axe/Lighthouse, screen reader.
- Follow-up (minor points): skip link "Skip to content" (4 languages) → `main#main`; global `:focus-visible` outline in
  `--text` colour; current setup step gets `aria-current="step"`. Build/test/check same results. Browser (fr, user's dev
  server): first Tab focuses the skip link (visible, 2px outline), Enter then Tab lands on the first control in main;
  `--accent` = #a94f27; language options read "🇫🇷 Français" etc.
- Follow-up: success messages (account save, login link sent) get `role="status"`; game feature icons are no longer tab
  stops (label still read via `.sr-only`, tooltip on hover only). Build/test/check same results; not checked in the browser.
- Follow-up: 4 skip links (content, navigation, search, footer; keys `nav.skip*` in 4 languages), targets `main#main`,
  `nav#nav`, `footer#footer` (tabindex -1) and the search trigger `#search`. Build/test/check same results. Browser (fr):
  each link shown on focus; Enter + Tab lands in main / nav ("Trouver un jeu") / footer; search link focuses the trigger,
  Enter opens the dialog with focus in its input. Not checked at mobile width.
- WCAG conformance check (axe-core 4, tags wcag2/21/22 a/aa/aaa, user's dev server, 11 pages × 1280px and 375px):
  Level AA: no violations. Level A: 2 failures — `button-name` on `#search` at 375px (GlobalSearch trigger, label hidden
  on mobile), `select-name` on setup/play (GameConfigForm select wrapped in a `<label>` with no text when `slotLabel` is
  empty). AAA: `color-contrast-enhanced` (`--muted` #6b665e 5.69:1, accent 5.47:1 < 7:1). Best practice: `#nav`
  landmark not unique on game pages, empty `th` + heading-order on score page. Not checked: screen reader, 200% zoom.
- Level A fixes: GameConfigForm slot `<select>` gets `aria-label` (step title + slot label); GlobalSearch trigger label is
  visually hidden (not `display: none`) under 640px so it stays the button's name. A first try with `aria-label` on the
  trigger broke 2.5.3 label-in-name on desktop (visible "… Ctrl K" not in the name), reverted. Build OK, 312 tests,
  check 0 errors / 2 existing warnings. axe rerun: Level A and AA pass on all 22 page×viewport runs.
- Best-practice fixes: game tabs `<nav>` labelled with the game name (landmark-unique), score table corner `<th>` gets a
  visually hidden "Category" (`score.category`, 4 languages), tie title h3 → h2 (heading-order). Game list infinite
  scroll removed (IntersectionObserver + sentinel), the "show more" button is now the only way to load the next 24.
  Build OK, 312 tests, check 0 errors / 2 existing warnings. axe: A, AA and best-practice pass on all 22 runs.
  Browser (home, 1280px): 24/166 shown, still 24 after scrolling to the bottom, 48 after one click on the button.
- AAA contrast: `--muted` #4d4943, `--accent` #863f1f, new `--danger` #950f1e (used by `.error` and the red text in
  GameActionsMenu, import, account); 12 game `--game-accent` darkened (same hue) to ≥ 7:1 on their surface, white and
  their contrast colour; 9 player colours in `colors.ts` darkened/lightened to ≥ 7:1 with their text colour (user's
  choice over redesigning badges). PlayerOrder colour button name now starts with its visible number (2.5.3).
  The wider run found 2 issues missed by the first audit: green badge 3.59:1 (Mage Knight solo, failed AA too) and the
  label-in-name mismatch (Dune ×2, Mage Knight setup/play). Build OK, 312 tests, check 0 errors / 2 existing warnings.
  axe on 155 pages × 2 viewports (every game tab + main pages): A, AA, AAA and best-practice pass on all 310 runs.
  Not checked: hover/open states (colour palette open, dialogs, menus), dark backgrounds in images, visual review.

### 2026-12-05 — Release v0.1.0
- `pnpm build`: OK. `pnpm test`: 25 files, 313 tests passed. `pnpm check`: 0 errors, 3 warnings (new: unused CSS
  selectors `fieldset` and `.pills .clear` in GameBrowser.svelte). `pnpm --filter api test:e2e`: 19 passed.

### 2026-12-06 — Release v0.2.0
- `pnpm build`: OK. `pnpm test`: 25 files, 313 tests passed. `pnpm check`: 0 errors, 3 warnings (unused CSS selectors
  in GameBrowser.svelte, unchanged). `pnpm --filter api test:e2e`: 19 passed.
