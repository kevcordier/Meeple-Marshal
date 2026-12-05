# ITERATION_LOG — Session log

> One short entry at the end of each work session: what was done, what remains. Most recent first.

## Template

```
### YYYY-MM-DD — <session topic>
- Done: …
- Verified: (EVALS link)
- Decisions: (ADR links)
- Open / to pick up: …
```

## Sessions

### 2026-11-28 — `add-game` skill

- Done: `.claude/skills/add-game/SKILL.md` (gather inputs → scaffold → English files → fr/de/es → API load
  validation → golden-rule checks → registers).
- Verified: EVALS 2026-11-28 `add-game` skill.
- Then: fixed BLK-001 (→ LRN-001); found BLK-002 (e2e depend on the removed `marchands-de-brume` game).
- Then: `add-game` uses RulesPal as default rules source (ADR-001).
- Then: game cover image (ADR-002): optional `cover.webp|jpg|png` + `coverCredit`, `GET /api/games/:slug/cover`,
  shown on the game page, catalogue cards and pick results. Verified: EVALS 2026-11-28 game cover image.
- Then: game facts (ADR-003): `released`, `designers` / `developers` / `artists` / `publishers`, `tags` with a
  40-id vocabulary translated in the web i18n; `GameFacts` block on the game page; Arnak filled from the
  publisher's page (BGG unreachable: BLK-003). Verified: EVALS 2026-11-28 game facts.
- Then: Arnak facts completed from the BGG credits page pasted by the user (BLK-003 workaround).
- Open / to pick up: BLK-002 (then add an e2e test for `/cover` with a fixture games folder); French API log
  messages and test titles; 2 oxlint warnings; browser check of the cover layout at phone width; no cover yet for
  `lost-ruins-of-arnak` (needs a rights-cleared image); BLK-003 (Arnak developers / artists from BGG); a test
  runner for `packages/shared` / `apps/web`; browser check of the game facts block.

### 2026-11-28 — Claude Code governance setup

- Done: CLAUDE.md, docs/PRD.md, docs/ARCHITECTURE.md, orchestrator agent, memory registers (all in English).
- Open / to pick up: automatic guardrails (hooks), per-domain rules, external tools (MCP).

### 2026-11-28 — One game flow: New game / Continue button, setup merged into play
- Done: ADR-004; `GameConfigForm`, `SetupChecklist`, `GameInProgress` components; `/play` as a 3-step flow with a
  compact header; session phase + setup progress persisted; Setup/Play tabs removed, `/setup` redirects; random
  picker links to `/play`; i18n keys in en/fr/de/es. Verified: EVALS 2026-11-28 merged setup + play.
- Open / to pick up: phone-width check of the stepper and sticky bar; a web test runner to cover `session.ts`.

### 2026-11-28 — Game slug convention: <english-name>-<year>
- Done: ADR-005; `gameSlugError` enforced at game load; `games/lost-ruins-of-arnak` → `lost-ruins-of-arnak-2020`
  (theme selector, specs, e2e); `pnpm new-game` checks the pattern and pre-fills `released`; template, games/README,
  add-game skill, README updated. Verified: EVALS 2026-11-28 slug convention.
- Open / to pick up: BLK-002 (e2e on a missing game); plays stored under the old slug are not migrated.

### 2026-11-28 — Player colours, players after the setup choices
- Done: ADR-005; colour palette + picker in `PlayerOrder`; colours in session, game view and setup draws;
  per-player choices follow reordering; player list moved under "Characters and modules". Verified: EVALS
  2026-11-28 player colours.
- Open / to pick up: optional `playerColors` in `game.yml`; store colours / teams with recorded plays.

### 2026-11-28 — Game added: Dune: Imperium – Uprising
- Done: `games/dune-imperium-uprising-2023/` (game, setup with leader pool, score by VP source + tiebreakers as
  0-point categories, play aids, 10 rules chapters incl. Rivals and six-player summaries, theme) with fr/de/es
  translations. CHOAM module modelled as a base-game setup module (`modules/choam/`, LRN-002). Sources: RulesPal rulebook + FAQ, rephrased.
  Verified: EVALS 2026-11-28 Uprising.
- Open / to pick up: cover image (file path needed); developers/artists from BGG credits (no BGG token);
  BLK-003 (no way to exclude 5 players); BLK-004 (play aids can't depend on a module); Rivals and six-player supplements not on RulesPal (summarized from FAQ);
  Bloodlines / Rise of Ix / Immortality not covered.

### 2026-11-28 — Per-player choices in the player list
- Done: generic for every `perPlayer` draw (Dune Uprising leaders, Arnak leaders): the select sits in the player's
  row and follows reorders/removals; new i18n key `setup.randomOf` (en/fr/de/es). Verified: EVALS 2026-11-28 Per-player.
- Open / to pick up: manual browser check on phone width.

### 2026-11-28 — Uprising: Rise of Ix
- Done: expansion `rise-of-ix` (Uprising combining rules: half overlay, observation posts on Ix boards, no Ix
  Conflicts), 6 leaders, setup/Rivals steps, play aids, rules chapter, Epic game as a combinable module
  (`modules/epic-game/`), CHOAM + Ix starting contracts; fr/de/es. Source: Ix rulebook (RulesPal text, the user's PDF
  link could not be rendered: no pdftoppm) + Uprising rulebook/FAQ. Verified: EVALS 2026-11-28 Rise of Ix.
- Open / to pick up: Rise of Ix bggId (unverified, left null); official es/de titles and Ix terms to confirm;
  BLK-003, BLK-004 (cover added later the same day).

### 2026-11-28 — Uprising: Immortality
- Done: expansion `immortality` (setup incl. Research Station overlay, Rivals step, 5 play aids, rules chapter),
  "Go to 11" as a combinable module (`modules/go-to-11/`), Epic + Immortality step; fr/de/es. Source: Immortality
  rulebook (RulesPal) + Uprising FAQ. Verified: EVALS 2026-11-28 Immortality.
- Open / to pick up: Immortality bggId (left null); Immortality's Carthag House Hagal cards have no Uprising
  equivalent — told to leave them out (own reading, not an official ruling); es title kept in English.

### 2026-11-28 — Uprising: Bloodlines
- Done: expansion `bloodlines` (8 leaders, Sardaukar Commanders setup incl. Ix and six-player placements, Rivals step,
  3 play aids, rules chapter), Tech Module as a combinable module (`modules/tech-module/`: Ixian Embassy, with Ix,
  Kota Odax, solo Rivals), CHOAM + Bloodlines step; fr/de/es. Source: Bloodlines rulebook (RulesPal) + Uprising FAQ.
  Verified: EVALS 2026-11-28 Bloodlines.
- Open / to pick up: Bloodlines bggId (null); BLK-006 (no AND of expansions in `when`); many card / tile / board
  space names kept in English or freely translated in fr/de/es.

### 2026-11-28 — Game mode step
- Done: play stepper step 1 "Players" → "Game mode" (`play.stepMode`); in the config form the expansions fieldset is
  titled "Expansions owned" (`common.expansionsOwned`) and each selected expansion gets a sub-section with the draw
  steps whose `when.expansion` is that expansion (generic, no game-specific code). `ExpansionPicker` gained
  `legend` and `sub` props; score / solo / play-log pages unchanged ("Expansions in play").
- Open / to pick up: browser check of the layout.

### 2026-11-28 — Expansion core module + module checkboxes
- Done: config form separates owned expansions (library) from played ones; each owned expansion's sub-section starts
  with a "<name>: core content" checkbox (`setup.expansionCore`) that makes it played, then its modules. Yes/no module
  steps (1 draw, 2 items, exactly one with `modules/<id>/`) render as checkboxes (unchecked = the other item, no
  longer random). Rule documented in games/README.md.
- Open / to pick up: browser check; owned-but-not-played expansions are not kept when going back from the setup
  checklist (only played ones are in the session).

### 2026-11-28 — Expansion modules in the choices block
- Done: the per-expansion groups (core content checkbox + modules) moved from the owned-expansions fieldset into the
  choices block; new "🎲 Random modules" button (`setup.randomizeModules`) flips each yes/no module at random,
  keeping characters, other draws and played expansions. `ExpansionPicker` `sub` prop removed (unused).

### 2026-11-28 — Random modules: expansions' core content too
- Done: "🎲 Random modules" first draws which owned expansions are played (core content), then each yes/no module
  among those now available.

### 2026-11-29 — Expansion core content as modules
- Done: API loads `modules/<expansion-id>/` and grafts it when the expansion is played (`after:` required); Uprising's
  Rise of Ix / Immortality / Bloodlines steps, rules and fr/de/es translations moved there; rules "filtered" notice
  names expansion modules; games/README + ADR + 3 specs.
- Open / to pick up: browser check; old in-progress setup checklists lose ticks on renamed steps.

### 2026-11-29 — Module names
- Done: optional `name:` in `modules/<id>/setup.yml` (+ `name:` in its i18n files), exposed as `ModuleDef.name`; used
  for the core-content checkbox and the rules "filtered" notice. Uprising: bloodlines → Sardaukar Commanders,
  rise-of-ix → Tech Tiles, immortality → The Bene Tleilax (fr/de/es translated). Folder ids unchanged.

### 2026-11-29 — Tech Module independent of the Sardaukar Commanders
- Done: BLK-007 / LRN-007 — Uprising core contents as yes/no modules (Tech Tiles, The Bene Tleilax, Sardaukar
  Commanders) with fr/de/es; owned expansion = in play; ADR-006 mechanism and module `name:` removed; specs rewritten.
- Open / to pick up: play.yml `when` cannot test a module (aids of Ix / Bloodlines core shown even when off).

### 2026-11-29 — Feature icons in the game list
- Done: `features` on `GameSummary` (shared + API), icons on the library cards, en/fr/de/es labels, spec.
- Done after: Dune Uprising orphan `play.actions` translations removed from i18n/{fr,de,es}.yml (actions had been
  removed from play.yml on purpose) — no more WARN at load.

### 2026-11-29 — Brass: Birmingham
- Done: new game `brass-birmingham-2018` (BGG 224517), rules from RulesPal rephrased, fr/de/es translations;
  credits from the BGG page and cover (box art © Roxley, 600 px jpg) supplied by the user.
- Open / to pick up: fr/de/es terms not checked against the official localized rulebooks; Nottingham/Shrewsbury VP values not given as numbers (icon-only in the source).
- Done after: Dune Uprising score sheet = final Victory Points only.

### 2026-11-29 — Ark Nova
- Done: new game `ark-nova-2021` (base game, solo included) from the Feuerland rulebook v1.0, fr/de/es translations.
- Open / to pick up: Marine Worlds expansion not covered; fr/de/es terms not checked against the localized rulebooks;
  score uses the target number read on the board (the CP → appeal conversion was not confirmed by a source).
- Done after: tie for first place → tiebreak rule shown + winner picked by hand (ADR-007).

### 2026-11-29 — Ark Nova: Marine Worlds
- Done: Marine Worlds expansion (setup, play aids, rules chapter, fr/de/es) from the official German rulebook; German
  translation aligned with Feuerland terminology. Cover: Ark Nova only (no per-expansion cover in the format, user choice).
- Open / to pick up: French and Spanish expansion names and terms not checked against the localized editions;
  alternative Action cards described generically (details in the official glossary).
- Done after: Brass Birmingham score sheet = final Victory Points + tiebreakRule.

### 2026-11-29 — Flip 7
- Done: new game `flip-7-2024` (no expansions, no solo, no cover) with fr/de/es translations.
- Open / to pick up: card names (Freeze, Flip Three, Second Chance) kept in
  English in fr/de/es pending the official localized terms; score sheet holds one running total (no per-round entry).
- Done after: BGG id 420087 confirmed (the official The Op Games page links boardgamegeek.com/boardgame/420087/flip-7);
  new optional `website` field in game.yml shown in the "about the game" block (ADR-008), Flip 7 links
  https://theop.games/products/flip-7.
- Done after: live round scores (ADR-009): new generic `score.yml` → `rounds` block (target, category, calculator of
  pick / number / multiplier / bonus / zero fields), shown on the Play page instead of the play.yml aids; Flip 7 gets
  its calculator (numbers, x2, modifiers, Flip 7 auto bonus, bust) in en/fr/de/es, `play.yml` and the `play:`
  i18n sections deleted (copies kept outside the repo during the session). Open: the dealer no longer rotates
  automatically (was `rotateFirstPlayer` in play.yml); the tie rule "everyone plays one more round" is offered as a
  button, not enforced.

### 2026-11-29 — Magical Athlete
- Done: new game `magical-athlete-2025` (no expansions, no solo; cover from the user-supplied box art, credited CMYK) with fr/de/es translations; new `racing` tag.
- Open / to pick up: gold/silver chip values (3/4/4/5 and 1/2/2/3) come from the RulesPal FAQ, only the top chips
  (3 and 1) are visible in the rulebook; racer names and "Mild Mile"/"Wild Wilds" kept in English in fr/de/es pending
  the official localized terms (IELLO fr, German edition); the 3-player Double Racer variant is in the rules only, not
  in setup.
- Done after: official website for every game (Roxley / CMYK product pages not read directly, rate-limited).
- Done after: Flip 7 cover (user-supplied box art) credited to The Op Games.

### 2026-11-29 — Spirit Island
- Done: new game `spirit-island-2017` (base game only, solo built in, no automa; cover from the user-supplied box art,
  credited Greater Than Games) with fr/de/es translations; setup pools for the 8 spirits, 3 adversaries and 4 scenarios.
- Open / to pick up: expansions (Branch & Claw, Jagged Earth, Feather & Flame, Nature Incarnate) not declared, their
  BGG ids are unverified; spirit/scenario names kept in English in fr/de/es pending the official localized names;
  cooperative team score not supported by the format ([BLK-010](BLOCKERS.md)); artists not listed (BGG unreachable).

### 2026-11-29 — Spirit Island expansions
- Done: Branch & Claw and Jagged Earth declared in `spirit-island-2017` (12 spirits, 3 adversaries, 7 scenarios as
  expansion pool items; setup steps, Event and token play aids, rules chapters 08–09) in en/fr/de/es; players up to 6.
- Open / to pick up: expansion BGG ids (null, unverified); no "expansion A or B" condition ([BLK-011](BLOCKERS.md)),
  so Jagged-Earth-only owners miss the four token play aids; Russia / Habsburg / Jagged Earth scenario difficulty
  levels and France per-level difficulty not given (on the panels, not in the readable text).

### 2026-11-29 — `when.expansion` list ("any of")
- Done: format extension ([ADR-010](ADR.md)): shared type + `conditionExpansions`/`matches`, zod schema, load check of
  declared expansion ids, web game form grouping, games/README + template; Spirit Island token / Event content now
  shared by Branch & Claw and Jagged Earth ([BLK-011](BLOCKERS.md) resolved, [LRN-010](LEARNINGS.md)).
- Verified: EVALS 2026-11-29 `when.expansion` list. Open: manual browser check not done.

### 2026-11-29 — Spirit Island: Feather & Flame, Nature Incarnate
- Done: both expansions declared (12 spirits, 2 adversaries, 3 scenarios, setup steps, Incarna / Upgrade play aids,
  Isolate aid now on [jagged-earth, feather-and-flame, nature-incarnate], rules chapters 10–11) in en/fr/de/es.
- Open / to pick up: the 4 expansion BGG ids are null (unverified); Nature Incarnate's second scenario not named in
  the readable rulebook (left out); Hearth-Vigil added from memory (8th spirit panel, not named in the rulebook text).

### 2026-11-29 — Game complexity and BGG link
- Done: `complexity` (light/medium/hard) in `game.yml` for the 7 games + template, BGG link derived from `bggId`,
  both in the game facts block (en/fr/de/es), docs (games/README.md, add-game skill), ADR-011.
- Verified: EVALS 2026-11-29 complexity + BGG link. Open: manual browser check; picker filter by complexity (idea).

### 2026-11-29 — New game: The Lord of the Rings: Fate of the Fellowship
- Done: `games/the-lord-of-the-rings-fate-of-the-fellowship-2025/` (game.yml, setup with difficulty / objectives /
  characters pools, play aids incl. solo, cooperative result sheet, 8 rules chapters, theme) in en/fr/de/es.
- Open: duration/age not verified on BGG; objective names left in English in fr/de/es (official localized card
  names unknown); in-game terms (Valor, Skies Darken…) translated without the localized rulebooks. Cover added (cover.jpg, 600 px, credited to Z-Man Games / Cory Godbey).

### 2026-11-29 — New game: Gloomhaven
- Done: `games/gloomhaven-2017/` (game.yml, setup with starting-class pool + solo steps, play aids incl. conditions
  and scenario-level table, per-character result sheet, 8 rules chapters, theme, cover) in en/fr/de/es.
- Open: no expansion (Forgotten Circles etc., BGG ids unverified); class names kept in English in fr/de/es
  (official localized names unknown); duration/age from memory, not checked on BGG.

### 2026-11-29 — New game: Harmonies
- Done: `games/harmonies-2024/` (game.yml, setup with board-side pool + Nature's Spirits yes/no module, play aids incl.
  solo refill, score sheet per landscape with river table / ×5 counts, 5 rules chapters + module rules, theme, cover)
  in en/fr/de/es.
- Open: expansions (Crescendo, Pulse, mini expansion) not covered, BGG ids unverified; duration/age and BGG weight
  from memory, not checked on BGG; fr/de/es terminology not checked against the localized rulebooks.

### 2026-11-29 — New game: Azul
- Done: `games/azul-2017/` (game.yml, setup with factory count per player count + colored/gray wall pool, play aids
  for the 3 phases, score sheet = score track + row/column/color bonuses with rows as tiebreaker, 5 rules chapters,
  theme, cover) in en/fr/de/es.
- Open: mini expansions not covered; BGG weight (≈1.8) from memory; fr/de/es terminology not checked against the
  localized rulebooks; rule search snippets dropping minus signs fixed in the same session (BLK-012 → LRN-011).

### 2026-11-30 — New game: Catan
- Done: `games/catan-1995/` (game.yml, setup with beginner map / variable island pool and `picked` steps, play aids
  for the turn + build/trade/development actions, score sheet by VP source, tie rule = no tie possible, 6 rules
  chapters with common questions, theme, cover) in en/fr/de/es.
- Open: expansions (5–6 players, Seafarers, Cities & Knights…) not covered; terrain hex counts and BGG weight (≈2.3)
  from memory, not in the extracted PDF text; es names of the special cards ("Gran Ruta Comercial", "Gran Ejército de
  Caballería") and fr/de/es terminology not checked against the localized rulebooks.

### 2026-11-30 — New game: Mage Knight Board Game
- Done: `games/mage-knight-board-game-2011/` (game.yml, setup with solo / 2-3 / 4-player scenario pools and one module
  per scenario — First Reconnaissance (+ solo), Full/Blitz Conquest, Solo Conquest, Full/Blitz Cooperation —, hero
  pool, Dummy player setup; play aids for the round, turn and Dummy turn; score sheet = Fame + achievements + titles +
  cities + solo/co-op mission; 8 rules chapters incl. Dummy player and scenarios; theme; cover) in en/fr/de/es.
- Open: the Dummy player is a play aid + rules, not an `automa.yml` (format gap BLK-013, extension proposed);
  expansions (Lost Legion/Volkare, Krang, Shades of Tezla) and other base scenarios (Mines Liberation, Druid Nights,
  team/PvP ones) not covered; fr/de terminology and the "joueur fictif" / "jugador ficticio" names not checked
  against the localized rulebooks; BGG weight (>4) from memory.

### 2026-11-30 — Catan: official expansions
- Done: `games/catan-1995/` extended with 8 expansions (5–6 players, Seafarers + 5–6, Cities & Knights + 5–6, Traders &
  Barbarians 2023 + 5–6, Explorers & Pirates): `board` pool now holds the 2 base layouts + 19 scenarios with their
  setup steps; yes/no modules `cities-knights` (steps + rules), `event-cards`, `friendly-robber`, `harbors-of-catan`;
  2- and 5–6-player steps; 7 expansion score categories; expansion play aids; rules chapters 07–10; all in en/fr/de/es.
  Players range now 2–6 (as Dune: the per-expansion player range is only described in setup steps).
- Open: expansion BGG ids are `null` (unverified); official fr/de/es scenario and card names not checked against the
  localized rulebooks; Wonder costs and scenario diagrams are referenced, not reproduced; Catan scenarios/promos,
  Geographies and fan expansions out of scope (user's choice).

### 2026-11-30 — Catan: BGG ids and Explorers & Pirates 5–6
- Done: expansion BGG ids filled (user links), 9th expansion Explorers & Pirates 5–6 added in 4 languages.
- Lesson: never state from memory that a product does not exist; BGG ids from memory were wrong once (E&P).
- Open: Seafarers / Cities & Knights / Traders & Barbarians ids still from memory.

### 2026-11-30 — Flip-deck automa (Mage Knight Dummy player)
- Done: generic `flipDeck` automa (ADR-012): shared simulation + types, API schema/translation/route, web
  `FlipDeckPanel` with i18n en/fr/de/es, `games/README.md` section, Mage Knight `automa.yml` + translations and a
  pointer in its Dummy player rules. BLK-013 resolved (LRN-015).
- Open: the Dummy play aids in `play.yml` still show for 2-3 player competitive games (no `picked` condition in
  play.yml); the 4×4 color split of the Basic Action decks comes from memory (the deck can be adjusted before starting).

### 2026-11-30 — Mage Knight: all expansions
- Done: The Lost Legion, Krang, Shades of Tezla and The Apocalypse Dragon declared (verified BGG ids); 4 Heroes; component
  setup steps; 16 scenario modules (solo / competitive / cooperative texts) in en/fr/de/es; Volkare's Return and Quest
  as **module automas** (flip deck with per-card texts, no reshuffle, frenzy); 7 play aids; 3 score categories; 4 rules
  chapters × 4 languages. Code: flip-deck options + module automas (ADR-013), Solo tab opponent choice, Play page picks
  the automa of the drawn scenario.
- Open: Volkare's Spells assumed one per color and Wolfhawk/Krang/Braevalar/Coral basic decks assumed 4 per color
  (adjustable before starting); Ultimate Edition "Dual Color Card" pack not covered; AD campaign book and Proxy player
  only summarized; expansion names kept in English in fr/de/es (localized titles unverified); fr/de/es terms of new
  abilities and Krang's Skill names not checked against localized rulebooks; content generated with a scratchpad
  script (not committed, see LRN-014).

### 2026-11-30 — Robinson Crusoe: Adventures on the Cursed Island
- Done: new game `robinson-crusoe-adventures-on-the-cursed-island-2012` (data only): base game from the 2nd-edition
  rulebook PDF (7 scenarios incl. King Kong), Voyage of the Beagle, Mystery Tales and The Book of Adventures; no automa
  (solo = Friday + Dog); Beagle KP score sheet; en/fr/de/es texts and rules; cover from the user's box-art image.
- Open: expansion BGG ids (144722, 238391, 299441) from secondary sites, BGG unreachable (403, empty BGG_API_TOKEN);
  scenario round counts other than Castaways (12), Beagle 4 (10), MT 4 (6), MT 12 (11) are left to the sheets;
  Book of Adventures scenarios not available (only its general shape); Mystery Tales and Book of Adventures names kept
  or translated without checking the localized editions; a few base-appendix details whose PDF text was garbled
  (Cannibal Island / Family Robinson extra rules) left out.

## 2026-11-30 — Merged library list

- Done: home page merges "supported games" and "other games of my BGG collection" into one sorted list with a filter.
- Picker page errors (4 svelte-check) were fixed in parallel by a concurrent edit (pick page, `pick-criteria.ts`);
  re-checked afterwards: build ✅, test ✅ (176), check ✅ (0/0), api e2e ✅ (11).

### 2026-11-30 — Picker search criteria
- Done: `/pick` criteria form (BGG username, players, min/max time, your min BGG rating, min/max weight, advanced
  family/mechanic filters, "save criteria in cookie"); BGG sync imports user rating, play times, weight, families and
  mechanics (`thing` endpoint, batches of 20); `GET /api/picker/options/:username`; en/fr/de/es keys.
- Verified: EVALS 2026-11-30 — picker search criteria.
- Decisions: ADR-014.
- Open / to pick up: BLK-015 (HTML entities in BGG names); a global thing cache if syncs of big collections get slow.

### 2026-11-30 — Library search and picker accordion
- Done: picker form extracted to `PickerPanel.svelte` (used by `/pick` and, `embedded`, in a `<details>` accordion on
  the library page); text search on the library list (case/accent-insensitive, combined with the filter buttons);
  `library.search*` keys in en/fr/de/es.
- Verified: EVALS 2026-11-30 — library list search + picker accordion.
- Open / to pick up: BLK-015 still open.

### 2026-11-30 — BGG name entities (BLK-015)
- Done: `decodeEntities` in the BGG client for names and families/mechanics; BLK-015 resolved (LRN-016).
- Verified: EVALS 2026-11-30 — BLK-015.
- Open / to pick up: libraries synced before the fix keep raw entities until synced again.

### 2026-11-30 — library advanced search + "Pick for me"
- Done: picker criteria filter the library list (`PickCriteriaFields.svelte`, rules in `@ubc/shared` pick.ts);
  "Pick for me" button draws a game among the visible ones; `library.pickForMe|picked|clearPick`, `pick.reset` keys.
- Verified: EVALS 2026-11-30 — library advanced search.

### 2026-11-30 — `bgg_items` as listing source
- Done: shared `bgg_items` table (game.yml data + translations, complexity enum, tags and mechanics relations,
  `library_items` ownership), catalogue copy on every games reload, library/picker read the DB only, user rating
  removed, picker criteria `minWeight/maxWeight` as levels and `tag` instead of family; BGG → tag mapping; web filters
  and en/fr/de/es keys. ADR-016.
- Verified: EVALS 2026-11-30 — `bgg_items` as listing source.
- Open / to pick up: BGG → tag mapping is partial (extend `bgg-tags.ts` as needed); expansions owned without their base
  game are not reported in `ownedExpansions`.

### 2026-11-30 — criteria panel in the search bar
- Done: the "What do we play?" accordion became a toggle button on the search row opening the criteria panel;
  form flattened to players, min/max time, single complexity level (sets both bounds), tag, mechanic (no "advanced"
  toggle); saved cookie criteria are read by the library page itself; catalogue-only games use their `complexity`
  and `tags`. i18n: `pick.complexity` added, `pick.minWeight|maxWeight|showAdvanced|hideAdvanced` removed.
- Open / to pick up: `PickerPanel.svelte` is no longer used since `/pick` was removed.

### 2026-11-30 — criteria cookie removed
- Done: "save criteria in cookie" checkbox and the whole cookie persistence removed (form, library page,
  `PickerPanel`); `pick.saveCookie` key removed from en/fr/de/es. Criteria now reset on each visit.
- Then: unused `pick-criteria.ts` and `PickerPanel.svelte` deleted (user's go-ahead); ARCHITECTURE.md updated.
  Build ✅ · tests ✅ (187) · check ✅.

### 2026-11-30 — game search page and My library page
- Done: home page logic moved to `GameBrowser.svelte` (`scope: 'all' | 'collection'`); `/` = game search (full list,
  hint to set a username), `/library` = My library (owned games only, username + BGG sync form). Nav: "Find a game" +
  "My library"; history "set your username" links now point to `/library`. New i18n keys `nav.search`,
  `search.title|needUser`, `library.needUser|emptyCollection` in en/fr/de/es. Build ✅ · tests ✅ · check ✅.

### 2026-11-30 — sort options on the game lists
- Done: `GameBrowser.svelte` gets a sort select (name, year, players, duration, complexity) and an asc/desc toggle,
  shared by `/` and `/library`; unknown values always last, ties by name; choice remembered in `localStorage`.
  New i18n keys `library.sortBy|sort.*|sortAsc|sortDesc` in en/fr/de/es. Build ✅ · tests ✅ · check ✅.

### 2026-11-30 — a page for every game
- Done: `GET /api/bgg/items/:bggId` (`LibraryService.item`, `BggItemController`, error `bggItemNotFound`) + web page
  `/bgg/[id]` for games the app does not support (BGG data: cover, facts, tags, mechanics, BGG link); supported games
  redirect to `/games/<slug>`. `GameBrowser` links unsupported games there instead of BGG. New i18n keys `bggGame.*`
  in en/fr/de/es. Build ✅ · tests ✅ (189) · check ✅ · e2e ✅.

### 2026-11-30 — `bgg_items` → `games`
- Done: Drizzle table `bgg_items` renamed `games` (schema, store, docs). Build ✅ · tests ✅ · check ✅ · e2e ✅.
- Local DB renamed too (table, constraints, sequence); `db:push` reports no changes.

### 2026-11-30 — BGG rank
- Done: `games.bgg_rank` column, `LibraryItem.rank` (shared), parsed from the collection `stats/rating/ranks`
  (overall rank), kept across catalogue copies. API listing and `GameBrowser` sort by rank by default (unranked last);
  rank shown on cards and on `/bgg/[id]`. i18n `library.sort.rank` / `library.bggRank` in en/fr/de/es.
- Local DB pushed (`bgg_rank` added). Pending: a BGG re-sync to fill the ranks.

### 2026-11-30 — import a game from BGG
- Done: web page `/import` (nav "Import from BGG"): help text with a BGG link, id or BGG URL field (`parseBggId`),
  submit → `POST /api/bgg/imports`, progress bar + step list polled from `GET /api/bgg/imports/:id`, link to the game
  page when done. API: `BggClient.fetchItemXml`/`parseItem` (`thing` endpoint), `LibraryService.saveBggItem`,
  `BggImportService` (ADR-017). i18n `nav.import`, `import.*` in en/fr/de/es; API message `bggImportNotFound`.
- Build ✅ · tests ✅ (203) · check ✅ · e2e ✅ · manual import of Cascadia ✅.
- Follow-up done the same day: imported games are listed in the game search (see next entry).

### 2026-11-30 — BGG games in the game search
- Done: `LibraryStore.listBggGames` (memory + Drizzle: kind `game`, BGG id, no slug), `LibraryService.bggGames`,
  `GET /api/bgg/items`; `/` loads them and `GameBrowser` lists those not owned (`Entry.known`), used by the search,
  sort and advanced criteria. Build ✅ · tests ✅ (204) · check ✅ · e2e ✅ · manual ✅.

### 2026-11-30 — Game id for BGG imports
- Done: `bggSlug` + `LibraryService.withSlugs` (import, collection sync, slug clash with `games/` folders),
  `GameRecord.slug`, `LibraryItem.id`, Drizzle catalogue detection via `lang`. Build ✅ · tests ✅ (223) · check ✅ · e2e ✅.

### 2026-11-30 — User accounts
- Done: `auth` module (magic link, sessions, `@me` owner), `account` module (`/api/me`), owner-aware library/plays/
  picker routes, web `/login`, `/auth/verify`, `/account`, saved locale and pick criteria, en/fr/de/es. Build ✅ ·
  tests ✅ (223) · check ✅ · e2e ✅ (15) · db:push ✅ · manual browser check ✅.

### 2026-11-30 — Game listings from the database, seed script
- Done: `GET /api/games` served from `games` (`CatalogController`, `toGameSummary`), manual selection checked against
  the DB, start-up copy of `games/` limited to the in-memory store, `apps/api/src/seed.ts` + `pnpm db:seed`.
  Build ✅ · tests ✅ (226) · check ✅ · e2e ✅ (15) · seed on local Postgres ✅.

### 2026-11-30 — Footer with usage rights and "Powered by BGG"
- Done: `<footer>` in `apps/web/src/routes/+layout.svelte`, `footer.*` keys in en/fr/de/es. Text badge used until
  the official BGG logo is added to `apps/web/static/`. Build ✅ · tests ✅ (226) · check ✅ · browser check ✅.
- Follow-up: play history/stats name their games from the database (`PlaysService` → `LibraryService.catalogGames`). Tests ✅ (227) · e2e ✅.
- Follow-up: lists link to `/games/<id>`; `reroute` hook + `/bgg-games/[id]` page; `/api/bgg/items/:id` by id or BGG id.
- Follow-up: one detail page for supported and BGG-only games (ADR-021); `reroute` hook emptied, `/bgg-games` gone.

### 2026-11-30 — Full BGG data on sync
- Done: `BggDetails` in `@ubc/shared`, `thing` data of games and expansions parsed in full (`bgg.client.ts`), jsonb
  `games.bgg_details`, `LibraryItem.bgg` on `GET /api/bgg/items/:id`, BGG page shows description + credits (ADR-022).
  Build ✅ · tests ✅ (231) · check ✅ · e2e ✅ (15) · lint ✅.
- To do: `pnpm --filter api db:push` on existing databases, then sync again.

### 2026-11-30 — `bgg_item_*` → `games_*`
- Done: `bgg_item_translations` / `bgg_item_tags` / `bgg_item_mechanics` renamed `games_translations` / `games_tags` /
  `games_mechanics` (schema, store, docs, ADR-016 addendum). Build ✅ · tests ✅ (231) · check ✅ · e2e ✅ (15) · lint ✅.
- To do: on other existing databases, rename the tables and constraints by hand (see EVALS) before `db:push`.

### 2026-11-30 — game.yml data from the database only
- Done: ADR-023. Game page, setup/score/plays/automa checks read `games`; seed stores locales and per-locale
  website/Melodice/expansion names; `GamesService` serves the companion content only. Build ✅ · tests ✅ (236) ·
  check ✅ · e2e ✅ (15) · lint ✅.
- Local database migrated (`db:push`) and seeded.

### 2026-11-30 — Basic game for games without `games/` folder
- Done: BGG-only games get "New game" (players → timer/turn order, no setup), an Overview + History tab, and their
  plays are saved (`PlaysService` falls back to the `games` row: no expansion, no score sheet). The ended game
  prefills the history form (players, expansions, timer duration). `/games/<bggId>` redirects to `/games/<game id>`.
  Build ✅ · tests ✅ (237) · check ✅ · e2e ✅ (15) · lint ✅.

### 2026-11-30 — bulk BGG import (top 100)
- Done: `apps/api/src/import-bgg.ts` + `pnpm --filter api db:import-bgg` (BGG ids, or `--ranks <boardgames_ranks.csv>
  --top N` from the BGG ranks dump), `library/bgg-ranks.ts` (`topRankedIds`, spec). Same save path as `/import`.
  Build ✅ · tests ✅ (240) · check ✅ · lint ✅ · e2e ✅ (15).
- Pending: the import itself — BGG has no ranking API and `/browse/boardgame` answers 403 to scripts, so the ranks
  dump must be downloaded by hand (BGG login required).

### 2026-11-30 — Expansions as a relation
- Done: `games.expansions` (jsonb) → `games_expansions` relation to `games` rows of kind `expansion` (ADR-024);
  "Expansions" section on the game page (`GameExpansions.svelte`, en/fr/de/es). Build ✅ · tests ✅ (245) ·
  check ✅ · e2e ✅ (15) · lint ✅.
- Local database migrated (`db:push`) and seeded.

### 2026-11-30 — Expansion pages: no game, link to the base game
- Done: `LibraryItem.baseGames` (reverse `games_expansions` lookup, `GameQuery.expansionIds`) on
  `GET /api/bgg/items/:id`; plays of an expansion refused (`gameNotFound`); the expansion page has no "New game" nor
  History tab, its `/play` and `/history` are 404, and it shows "Base game: <link>" + a notice (en/fr/de/es).
  Build ✅ · tests ✅ (245) · check ✅ · e2e ✅ (15) · lint ✅. Checked on the dev servers (Postgres): Arnak
  "Expedition Leaders" lists its base game, play POST → 404, page without play/history links.

### 2026-11-30 — BGG rank on supported game cards
- Done: the game list shows (and sorts by) the BGG rank of supported games outside the collection
  (`GameBrowser.svelte`, BLK-019 / LRN-020). Build ✅ · tests ✅ (245) · check ✅.

### 2026-11-30 — BGG data in columns
- Done: `games.bgg_details` (jsonb) replaced by columns (shared description/age/credits columns, new image, alternate
  names, ratings, weight) and the `categories`/`families` relations (ADR-025); API contract unchanged.
  Build ✅ · tests ✅ (245) · check ✅ · e2e ✅ (15) · lint ✅ · store round trip on a throwaway database ✅.
  Dev database migrated (`bgg_details` dropped, `db:push`) and the 214 BGG ids re-imported (214/214).

### 2026-12-01 — Melodice link
- Done: `melodice_url` removed from `games_translations` and from the translation files format; the web builds
  `https://melodice.org/playlist/<slug>/` when the game has no `melodiceUrl`; the button moved from the game sheet to
  the play page header (ADR-026). Build ✅ · tests ✅ (245) · check ✅ · e2e ✅ (15) · lint ✅. Dev database not
  migrated yet.

### 2026-12-01 — Global game search
- Done: `GlobalSearch.svelte` in the header — Ctrl+K / Cmd+K (or the button) opens a modal autocomplete over the
  catalogue (`GET /api/games`, loaded on first open), accent-insensitive, prefix > word start > substring ranking,
  ↑/↓/Enter/Esc, opens `/games/<slug>`. New `search.*` keys in en/fr/de/es. Build ✅ · tests ✅ (245) · check ✅.
- Follow-up: the global search also lists every BGG-known game and expansion (page `/games/<id>`), supported games
  first. Build ✅ · tests ✅ (245) · check ✅.
- Follow-up: the search box of the game listings (Find a game, My library) gets the same autocomplete (best matches
  among the visible games, ↑/↓/Enter opens the page, Esc closes); typing still filters the grid. Build ✅ · tests ✅
  (245) · check ✅.

### 2026-12-01 — Popularity score
- Done: domain "Popularity" (ADR-027): shared types and weights (`packages/shared/src/popularity.ts`), anonymous
  event log + totals (memory and Drizzle stores), `GET /api/popularity?period=`, `POST /api/popularity/:id/view`,
  recording hooks in `LibraryService.setManual` / `syncBgg` and `PlaysService.add`, compaction command
  `pnpm db:compact-popularity`; web: "Popularity" sort with a week / month / all-time selector in `GameBrowser`
  (BGG rank as tiebreaker), page view tracked once per session on `/games/<id>`; i18n en/fr/de/es; docs.
  Build ✅ · tests ✅ (257) · check ✅ · e2e ✅ (16) · lint ✅.
- Next: `pnpm --filter api db:push` on the dev database (two new tables, additive), schedule the compaction (cron).

### 2026-12-01 — Game images from the database
- Done: the `cover.jpg` files, `coverCredit`, the `/api/games/:slug/cover` route and `hasCover` are removed; the game
  page, cards and suggestions use `GameSummary.thumbnail` (`games.thumbnail`, ADR-028). Docs updated.
  Build ✅ · tests ✅ (246) · check ✅ · e2e ✅ (16) · lint ✅.
- Next: `pnpm --filter api db:push` on the dev database (drops `games.cover_credit`).

### 2026-12-01 — Game added: Pandemic Legacy: Season 1
- Done: `games/pandemic-legacy-season-1-2015/` (BGG 161936): game.yml, setup (5 starting characters pool, hand size
  per player count), play aids, theme, 6 rule chapters, fr/de/es translations. Spoiler-free on purpose (campaign-start
  rules only); no score.yml (win/loss game), no automa (none official), no expansions (none exist).
  Source: official Z-Man rulebook PDF linked from RulesPal + spoiler-free RulesPal FAQ answers.
  Build ✅ · tests ✅ (246) · check ✅.
- Next: `pnpm db:seed` on the dev database; have native speakers check the fr/de/es in-game terms.

### 2026-12-01 — Game sheet: long descriptions clamped
- Done: new `GameDescription.svelte` (3-line clamp, button shown only when the text overflows, full text in a native
  `<dialog>`, closes on ✕ / Escape / backdrop click); used in `routes/games/[slug]/+layout.svelte`; i18n keys
  `game.description.more` / `game.description.close` in en/fr/de/es. Build ✅ · tests ✅ · check ✅ · browser ✅.
- Also fixed (BLK-020 / LRN-021): `pnpm db:seed` failed on a duplicate expansion slug (Dune Uprising's Bloodlines);
  `saveCatalogExpansions` now reuses the row holding the fallback slug. Tests ✅ (247) · e2e ✅ · lint ✅.

### 2026-12-01 — Infinite scroll in the game listings
- Done: `GameBrowser.svelte` renders 24 games per page with an `IntersectionObserver` sentinel + "Show more" fallback
  (ADR-029); i18n keys `library.showing` / `library.showMore` in en/fr/de/es. Build ✅ · tests ✅ · check ✅ · browser ✅.

### 2026-12-01 — `games/` inserted into the database at start-up (ADR-030)
- Done: `LibraryService.onModuleInit` now also listens to `games/` reloads with a persistent store and inserts only the
  missing games (`insertMissingCatalog`, insert-only `syncCatalog`); existing rows are never updated. `db:seed` kept to
  overwrite. Test added in `library.service.spec.ts`; README, games/README, ARCHITECTURE, seed.ts doc updated.
- Build ✅ · tests ✅ (248) · check ✅ · e2e ✅ (16) · lint ✅. Not checked: start-up against a real PostgreSQL.

### 2026-12-01 — Expansions identified by their slug (ADR-031)
- Done: `games_expansions.key` dropped; game.yml `expansions: [{ slug, name, bggId }]` and every reference in the game
  files / i18n use the slug (`<bgg-name>-<year>`); seed matches expansion rows by BGG id then slug and writes the yml
  slug on them. Dune Uprising content aligned with its game.yml slugs (it did not load before). Fixture expansion
  renamed `mist-lighthouses-2021`; specs, games/README, template and add-game skill updated.
- Build ✅ · tests ✅ (249) · check ✅ · e2e ✅ (16) · lint ✅. Pending: `db:push` + `db:seed` on the local database.

### 2026-12-01 — FlipToons added
- Done: `games/fliptoons-2025/` (game, setup, score, play, theme, 8 rules chapters, fr/de/es i18n and rules) with
  Big Button, Big Button 2 and Season 2 (combined game); no automa (the official solo mode is setup + rules).
  Sources: Thunderworks rulebooks via RulesPal, BGG XML API for credits and ids.
- Build ✅ · tests ✅ (249) · check ✅. Format gap logged as BLK-021. Pending: `pnpm db:seed` for a PostgreSQL database.

### 2026-12-01 — Expansions on BGG-only game pages
- Done: BGG `boardgameexpansion` links parsed and stored (`games_bgg_expansions`, ADR-032), returned by
  `GET /api/bgg/items/:id`, shown by `GameExpansions` (BGG link when the expansion has no page).
- Pending: `pnpm --filter api db:push`, then a BGG sync to fill the links of existing rows.

### 2026-12-01 — Base games of BGG expansions
- Done: inbound BGG expansion links parsed and stored (`games_bgg_base_games`, ADR-033); an expansion's base games
  are resolved both ways on BGG ids; base games without page link to BGG on the expansion page.
- Pending: `pnpm --filter api db:push`, then a BGG sync/import to fill the links of existing expansion rows.

### 2026-12-01 — BGG link tables removed
- Done: `games_bgg_expansions` / `games_bgg_base_games` dropped (code + database); expansions and base games read from
  `games_expansions` for every game (ADR-034).

### 2026-12-01 — Expansion links made at the BGG sync of the expansion
- Done: an expansion synced or imported from BGG is linked (`games_expansions`) to its BGG base games already saved
  (ADR-035); no schema change.
- Pending: check `linkExpansions` against PostgreSQL; resync existing expansions to create their links.

### 2026-12-01 — Relations between games
- Done: `games_relations` table (sequel / reimplementation / standalone, ADR-036), filled from game.yml `relations`
  and BGG re-edition links; returned on game pages and shown in a "Related games" card (en/fr/de/es).
- Pending: `pnpm --filter api db:push`, then `pnpm db:seed` / a BGG sync; check the Drizzle store and the page in a
  browser.

### 2026-12-01 — Expansions moved to `games_relations`
- Done: `games_expansions` dropped from the schema, expansion links stored as `games_relations` rows of type
  `expansion` with a position (ADR-037); migration SQL written and tested on a copy of the dev database.
- Done after: migration run on the dev database (34 links moved, schema in sync).

### 2026-12-01 — Admin role, relations added from the game page
- Done: `users.role` + `ADMIN_EMAILS`, `POST /api/games/:id/relations` (admins only, source `admin`), "+" form in the
  "Related games" card (autocomplete + relation type), en/fr/de/es (ADR-038).
- Pending: `pnpm --filter api db:push` on the dev database; no route to delete a relation yet.


### 2026-12-01 — BGG import admins only
- Done: `/api/bgg/imports` routes behind `requireAdmin`, `/import` page and nav link admin-only, en/fr/de/es (ADR-039).

### 2026-12-01 — Slay the Spire: The Board Game added
- Done: `games/slay-the-spire-the-board-game-2024/` (game.yml, setup with hero pool, play aids for rooms and the
  combat round, 9 rules chapters, theme) with fr/de/es texts and rules. Base game only; no automa (official solo is
  one hero + Loaded Die); no score.yml (co-op win/lose, no score pad). Source: RulesPal rulebook page.
- Verified: see EVALS 2026-12-01 "Game added: Slay the Spire".
- Open / to pick up: Downfall expansion (BGG 454971) left out until an official rulebook is available; hero names
  kept in English in fr/de/es (official localized names not verified); run `pnpm db:seed` to add the game to the dev
  database.

### 2026-12-01 — The Crew: Mission Deep Sea added
- Done: `games/the-crew-mission-deep-sea-2021/` (game.yml, generic mission setup incl. 2-player Tonoja steps, score =
  attempts per mission, play aids for the trick and the logbook symbols, 8 rules chapters, theme) with fr/de/es texts
  and rules. Base game only; no automa (none exists). Missions left to the logbook (not reproduced). Sources: Thames &
  Kosmos rulebook via RulesPal (page + PDF) and RulesPal FAQ; facts from the BGG XML API.
- Verified: see EVALS 2026-12-01 "Game added: The Crew: Mission Deep Sea".
- Open / to pick up: "Captain for the Day" promo (BGG 350373) left out by choice; logbook symbol names in fr/de/es are
  descriptive, not checked against the localized rulebooks; relation to The Crew: The Quest for Planet Nine comes from
  BGG sync only; run `pnpm db:seed` to add the game to the dev database.

### 2026-12-01 — Lost Ruins of Arnak solo rival
- Done: `games/lost-ruins-of-arnak-2020/automa.yml` (5 dig tiles + 5 green/red pairs, round-by-round details read
  from the official rulebook pp. 20–21, rephrased) with fr texts; generic format extension `hard` / `difficulty` /
  `tiebreaker` (ADR-040) across shared, API (`dealAutoma`, `level` / `hard` query) and web (`AutomaPanel`), docs in
  games/README.md; bug BLK-023 fixed.
- Verified: see EVALS 2026-12-01 "Lost Ruins of Arnak solo rival".
- Open / to pick up: Twisted Paths purple rival tiles (a third, harder version) not modelled; de/es game texts.

### 2026-12-01 — `withoutExpansion` conditions, conditional and reshuffle automa cards
- Done: `when: { withoutExpansion }` everywhere `when` works (validated against game.yml), automa cards with `when`
  and `reshuffle: true`, deck route `players` (default 1), Play page / Solo tab pass the player count, reshuffle note
  in en/fr/de/es; docs in games/README.md, README.md, add-game skill (ADR-041).
- Verified: see EVALS 2026-12-01 "`withoutExpansion` conditions, conditional and reshuffle automa cards".
- Open / to pick up: use the new fields in games/dune-imperium-2020/automa.yml (House Hagal); browser check.

### 2026-12-01 — Arnak rival: Twisted Paths solo rules
- Done: from the official Twisted Paths rulebook (pp. 8, 10, rephrased): purple versions of the 5 rival actions
  (+2 difficulty, only with Twisted Paths) and the Spider / Owl Temple tiles as module automas extending the game's
  rival (`modules/{spider,owl}/automa.yml`, fr texts). Format: `hard` replaced by multi-variant `variants` /
  `difficulty.variants`, plus `extendsGame` (ADR-040 updated); BLK-024 fixed.
- Verified: see EVALS 2026-12-01 "Arnak rival: Twisted Paths purple tiles…".
- Open / to pick up: Rival Objectives mini-expansion (5 objective tiles, 3 drawn each round) not modelled; de/es texts.

### 2026-12-01 — Arnak rival objectives
- Done: generic automa `roundDraw` (ADR-041: shared helpers, schema, translation, deal, `RoundDrawPanel`, UI keys in
  en/fr/de/es, docs in games/README.md) and Arnak's 5 rival objectives (Twisted Paths p. 9, rephrased) with fr texts;
  BLK-025 (options not following the expansions) fixed.
- Verified: see EVALS 2026-12-01 "Arnak rival objectives".
- Open / to pick up: "first objective worth 4" tweak not modelled; de/es game texts.

### 2026-12-01 — Dune: Imperium
- Done: `games/dune-imperium-2020/` (game.yml, setup with leaders / solo Rival leaders / difficulty pools, score,
  play aids with every board space, 11 rules chapters, House Hagal `automa.yml` of 50 card entries, modules
  tech-module / epic-game / go-to-11, en/fr/de/es). Rules rephrased from RulesPal (base, Rise of Ix, Immortality,
  Bloodlines); House Hagal card swords cross-checked with the Chatanga/DuneImmorality TTS mod. Format extension
  `withoutExpansion` + conditional / reshuffle automa cards (ADR-042, done by the orchestrator agent; its ADR entry
  was lost to a concurrent edit and re-added).
- Verified: see EVALS 2026-12-01 "Dune: Imperium".
- Open / to pick up: Tuek's Sietch and Acquire Tech Hagal cards can't see the Leader / Tech Module pick (text says
  to skip); no cover image; Uprising's game.yml could declare a relation to this game; de/es names unchecked.
### 2026-12-01 — Automa setup in the game mode step
- Done: `automa.yml` → `players` (Arnak `max: 1`, Dune `max: 2`), `automaPlays`, Automa block in the game mode step
  (on/off, difficulty and round-draw options via the new `AutomaOptions.svelte`, shared with `AutomaPanel`), deck
  started with those options in game, automa hidden when off or out of range; UI keys in en/fr/de/es; docs (ADR-043).
- Verified: see EVALS 2026-12-01 "Automa setup in the game mode step".
- Open / to pick up: Mage Knight's Dummy player has no `players` range (still offered at any count).

### 2026-12-01 — Automa seats in the player list
- Done: `automa.yml` → `seats` (Dune `{ 1: 2, 2: 1 }`), robot / AI names, robot rows in `PlayerOrder` and the game's
  turn order (`GameSession.bots`, `humanCount`), docs and tests (ADR-043 update).
- Verified: see EVALS 2026-12-01 "Automa seats in the player list".
- Open / to pick up: robots are seated last (Arnak's rival should start every round: move it first by hand).

### 2026-12-03 — Add Star Wars: Rebellion
- Done: `games/star-wars-rebellion-2016/` (game.yml with BGG facts, setup with a start choice first game / full setup /
  Rise of the Empire units and team-game steps, record-only score sheet, play aids, 9 rules chapters, theme) with
  fr/de/es translations; Rise of the Empire (BGG 226840) supported: setup swaps, mission sets, cinematic combat aids,
  rules chapter. No automa (no official solo mode).
- Verified: see EVALS 2026-12-03 "Add Star Wars: Rebellion".
- Open / to pick up: localized in-game terms and card names not checked against the fr/de/es rulebooks (card names
  left in English); not looked at in the browser; `pnpm db:seed` needed on a database-backed install.

### 2026-12-03 — Favourites and ⋮ game menu
- Done: favourites (`Library.favorites`, `PUT /library/:username/favorites/:id`), manual add/remove for every game,
  `GameActionsMenu` in the game list and the game page (favourite, My library, end the game in progress), "Favorites"
  filter, i18n en/fr/de/es, tests (ADR-044).
- Verified: see EVALS 2026-12-03 "Favourites, My library actions and ⋮ game menu".
- Open / to pick up: run `pnpm db:push` on database-backed installs; not tested signed in or on PostgreSQL.

### 2026-12-04 — Add Twilight Imperium: Fourth Edition
- Done: `games/twilight-imperium-fourth-edition-2017/` (game, setup with first-game / complete setup and 10/14-point
  track, score by VP source, play aids with the 8 strategy cards, 8 rule chapters) with Prophecy of Kings (315895) and
  Thunder's Edge (451388); en/fr/de/es. No automa (no official solo mode); Twilight Codex only mentioned.
- Verified: see EVALS 2026-12-04 "Add Twilight Imperium: Fourth Edition".
- Open / to pick up: localized terms not checked against the fr/de/es rulebooks; Thunder's Edge names (factions,
  revised Construction/Warfare exact text) kept in English or summarized; no faction pool for complete setup (players
  choose freely); `pnpm db:seed` needed on a database-backed install; not looked at in the browser.

### 2026-12-04 — Audit fixes 1-4
- Done: ponytail repo audit, then fixes 1-4 (BLK-030 / LRN-030): admin-only `POST /games/reload`, sign-in links
  limited per client IP (+ `TRUST_PROXY`), atomic `LibraryStore.updateLists`, `lowestWins` in play stats; tests.
- Verified: see EVALS 2026-12-04 "Audit fixes 1-4".
- Open / to pick up: audit findings 5-10 (BGG calls not serialized across syncs, non-atomic BGG username claim, cookie
  decode 500, O(n²) stats grouping, empty `apps/web/src/hooks.ts`, French comments); set `TRUST_PROXY` on deploy.

### 2026-12-04 — Audit fixes 5-10
- Done: BGG requests queued process-wide, race-safe and re-runnable BGG username claim, cookie decode guard, stats
  grouping, `apps/web/src/hooks.ts` deleted, French comments/logs translated (BLK-031 / LRN-031).
- Verified: see EVALS 2026-12-04 "Audit fixes 5-10".
- Open / to pick up: a large BGG sync still holds one HTTP request for minutes (background job like the BGG import
  would fix it); set `TRUST_PROXY` on deploy; nothing committed yet.

## 2026-12-04 — GCP deployment
- SvelteKit `/api` relay (ADR-046), docs/DEPLOY-GCP.md, first deploy on Cloud Run (`ubc-api`, `ubc-web`) with Neon.
- Fixed BLK-033 (unreadable game files in the API image). Next: SMTP secret, custom domain, check client IP.

## 2026-12-05 — Rename to MeepleMarshal
- Display name, docs, mail subjects and root package renamed; `assets/logo.svg` copied to
  `apps/web/src/lib/assets/logo.svg` (header + favicon, replaces favicon.svg).
- Kept on purpose: `ubc*` cookies / localStorage keys (renaming logs users out and drops local data), `@ubc/shared`,
  GCP project and Cloud Run names, repo URL, local DB credentials.
- Verified: build, 309 unit tests, 19 e2e, svelte-check 0 errors (2 pre-existing warnings in GameBrowser).

## 2026-12-05 — War of the Ring: Second Edition
- New `games/war-of-the-ring-second-edition-2011/` (base + Lords, Warriors, Kings of Middle-earth; no automa) from the
  French rulebook v2.2 and RulesPal for the expansions, with en/fr/de/es i18n and rules. Two rulebook errors fixed in
  the setup (Iron Hills, Elves reinforcements). Verified: see EVALS. Nothing committed.

## 2026-12-05 — Remove the remaining `ubc` names
- `@ubc/shared` → `@meeple-marshal/shared`; cookies `mm_session` / `mm-locale`, localStorage `mm:*` (users are logged
  out and lose local preferences once); Cloud Run `meeple-marshal-api` / `-web` / `-compact-popularity` and Artifact
  Registry repo `meeple-marshal` (ci.yml, DEPLOY-GCP.md); local Postgres `mm:mm@…/mm`; test temp dirs.
- Kept: GCP project id `ultimate-boardgame-companion` (immutable), historical entries in EVALS / ITERATION_LOG.
- Verified: build, 309 unit tests, 19 e2e, svelte-check, oxlint all pass.

## 2026-12-05 — Audit fixes 1–3
- API made internal-only and capped at one instance in DEPLOY-GCP.md (+ `--max-instances 1` in the deploy job);
  popularity views moved to `POST /api/games/:id/view`, recorded for known games only. BLK-034 / LRN-034 / ADR-048.
- To do on GCP by hand: apply the network and instance settings, then check the client IP in the API logs.

## 2026-12-05 — SEO lot 1
- Added `/sitemap.xml`, `/robots.txt` (replaces static/robots.txt), root-layout SEO tags fed by `page.data.seo`,
  JSON-LD on game sheets, fallback head for client-only pages, `app.tagline` / `app.description` in 4 languages. ADR-049.
- Next: locale URLs + hreflang (one language indexed today); server-render the home page.

## 2026-12-05 — Terraforming Mars added
- `games/terraforming-mars-2016/`: base game + Hellas & Elysium, Venus Next, Prelude, Colonies, Turmoil (BGG ids
  checked through the XML API). Maps as modules (`hellas`, `elysium`), Corporate Era as a yes/no module, colony tiles
  as a pool per player count. Solo mode as setup steps and rules; no automa (MarsBot, the separate official Automa
  expansion, left out by decision). Rules rephrased from RulesPal; fr/de/es complete.
- Lesson: at intake, scan the RulesPal rulebook header links for a `-automa` expansion before saying a game has none.

## 2026-12-05 — SEO lot 2
- `?lang=` picks the page language (then saved), canonical per language, hreflang alternates (layout + fallback head),
  og:locale with territory, sitemap × 4 languages, README updated. ADR-050.
- Next: server-render the home page content; submit the sitemap in Google Search Console once deployed.

## 2026-12-05 — Error pages
- `routes/+error.svelte`: friendly localized page (5xx "bug in my boot" + retry, 404 not found, other 4xx their
  message), noindex. `src/error.html`: static English fallback when the root layout itself fails. 6 i18n keys × 4.

## 2026-12-05 — One library list (ADR-052)
- The BGG sync adds the collection to the same list as the games added by hand (`libraries.manual`); `library_items` and
  `LibraryItem.source` are gone, so any game can be removed from the game menu. SQL migration in `apps/api/migrations/`.
- Next: run the migration on Neon before `db:push` at the next deploy.

## 2026-12-05 — Mobile header
- Under 640px: top bar reduced to logo, search and an account icon; main links move to a tab bar fixed at the
  bottom (48px targets, `env(safe-area-inset-bottom)`, `viewport-fit=cover`); the language selector moves to the footer.
  The screen wake lock during a game already existed (`GameInProgress.svelte`).
- Game list toolbar (`GameBrowser.svelte`), under 640px: one line per group — filter chips scrolling sideways, search,
  the two actions side by side, sort behind a divider. CSS only.
- Sort direction merged into the sort select (`<key>:asc|desc` options, ↑/↓ in the label); the toggle button and its
  `library.sortAsc` / `library.sortDesc` keys (4 languages) are gone.
- Sort options cut to BGG rank (best first), Popularity (most popular first), Name ↑/↓, Year ↑/↓; players, duration
  and complexity sorts removed with their i18n keys. An old saved sort no longer offered falls back to the default.
- Sort label "Year" renamed "Release date" in the 4 languages (BGG only gives the year: same sort). build/test/check OK.
- Game list: the sort row now sits under the advanced search panel (panel right after its button); Favorites filter is
  a ★ button (aria-label/title keep the word); "Supported" label shortened in 4 languages. build/test/check OK,
  checked in the browser at 375px and 1280px.
- Game pages compact header (play/score/…), under 640px: title on its own line, Melodice + ⋮ menu below. build/test/check OK, checked at 375px and 1280px.
- BGG import link (admins only) moved from the main nav / mobile tab bar to the footer. build/test/check OK; not checked signed in as admin.
- Accessibility audit + fixes: errors announced (`role="alert"`), rule search labelled, language selector shows names
  next to flags, base accent darkened to pass AA contrast. build/test/check OK; no browser or screen-reader check.
- Accessibility minor points: skip link, global focus-visible outline, `aria-current="step"` on the setup checklist.
  build/test/check OK; skip link checked in the browser by keyboard.
- Accessibility: success messages announced (`role="status"`), feature icons removed from the tab order. build/test/check OK.
- Skip links extended to content, navigation, search and footer (4 languages). build/test/check OK, checked by keyboard.
- WCAG check with axe (A/AA/AAA, 11 pages, desktop + mobile): 2 Level A failures fixed (unnamed slot select in setup,
  unnamed search button on mobile). A and AA now clean in axe; AAA contrast not addressed. build/test/check OK.
- axe best-practice points fixed (game nav label, score table header, tie heading level); game list infinite scroll
  replaced by the "show more" button only. build/test/check OK, axe clean (A/AA/BP), button checked in the browser.
- WCAG AAA contrast: base muted/accent/danger, 12 game accents and 9 player colours adjusted to ≥ 7:1; colour button
  label-in-name fixed; theme contrast rule added to games/README and add-game skill. axe clean (A/AA/AAA/BP) on 310 runs.
