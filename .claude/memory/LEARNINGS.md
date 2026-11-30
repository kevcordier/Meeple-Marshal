# LEARNINGS — Lessons learned

> The fix for every blocker, and any reusable lesson. Read before tackling a problem that looks like a past one.

## Template

```
### LRN-001 — <one-line lesson>
- Date: YYYY-MM-DD
- Origin: BLK-XXX (or "discovery")
- Root cause: why it happened
- Fix: what solved it
- Prevention: test added, rule to follow, guardrail to consider
```

## Lessons

### LRN-001 — Assert on the message key, not on the translated text
- Date: 2026-11-28
- Origin: BLK-001
- Root cause: `bgg.client.spec.ts` matched the French text of an `AppException`; the default locale became
  English, so the text changed while the behaviour did not.
- Fix: the spec now checks `key: 'bggUnknownUser'`, the `username` param, the `AppException` type and the 404
  status (titles translated to English).
- Prevention: for any `AppException`, test `key` / `params` / status, never the rendered message.

### LRN-002 — A module in the base box is not an expansion
- Date: 2026-11-28
- Origin: user correction while adding `dune-imperium-uprising-2023` (CHOAM first modelled as an expansion)
- Root cause: "optional content" was conflated with "expansion". In this project an expansion is a separate product
  (BGG entry, owned or not); a module is optional content chosen at setup, either from the base box or brought by
  an expansion (one expansion can bring several modules).
- Fix: CHOAM is now a `modules` pool item (`none` / `choam`) with `modules/choam/` (contract and Shaddam steps,
  rules, fr/de/es). Shaddam left the random leader pool: the module step offers him as an optional choice.
- Update (same day): modules can be combined in one Dune: Imperium game, so a single `count: 1` pool was wrong;
  each module now has its own yes/no pool and step (`choam-module`: `no-choam` / `choam`). A multi-select
  `choose` (min/max) would be the generic alternative if toggles get unwieldy (format change → orchestrator + ADR).
- Prevention: add-game skill now states the expansion-vs-module rule and the combinable-modules pattern.

### LRN-003 — A module's `after:` only works on a later step
- Date: 2026-11-28
- Origin: Rise of Ix Epic game module for `dune-imperium-uprising-2023`
- Root cause: `setup.service.ts` grafts a module step right after the choice step when its `after:` target was
  already passed; the Epic "Conflict deck" step landed after the regular deck had been built.
- Fix: module choice steps (`choam-module`, `epic-game-mode`) moved right after `board`, before the steps they adjust.
- Prevention: rule added to the add-game skill.

### LRN-004 — `expansions` in i18n files is id → plain string
- Date: 2026-11-28
- Origin: BLK-005
- Fix: `rise-of-ix: "L'Avènement d'Ix"` in `i18n/fr.yml`.
- Prevention: after any translation edit, re-run the add-game validation (game listed + `grep WARN|ERROR` in the API
  log): a YAML that parses can still fail the schema, and the whole game is then skipped, not just the language.

### LRN-005 — Reading rulebook PDFs without poppler
- Date: 2026-11-28
- Origin: Rise of Ix / Immortality PDFs sent by the user could not be rendered (`pdftoppm` missing).
- Fix: a 3-line Swift script with PDFKit (`PDFDocument(url:)`, `page(at:).string`) extracts the text; both official
  PDFs matched the RulesPal text used for the game files (key numbers cross-checked).
- Prevention: tip added to the add-game skill (rules source section).

### LRN-006 — E2E tests run on fixture games, not on the real catalogue
- Date: 2026-11-28
- Origin: BLK-002
- Fix: the e2e suite sets `GAMES_DIR` (and `GAMES_WATCH=false`) to `apps/api/test/fixtures/games/`, which holds one
  fictional game, `mist-merchants-2020` (written in French, en/de/es translations, localized rules, a multiplier
  and a table score category, one expansion). Every test, play history included, targets it; titles are in English.
- Prevention: never point an API test at a real `games/` folder; content changes (renames, removals) must not
  break tests. When a test needs a new format feature, add it to the fixture game. Rule search with no `lang`
  uses the app default locale (en), so a test on source-language rules must pass `lang` explicitly.

### LRN-007 — An expansion's content is split into yes/no modules; "owned" = "in play" ([BLK-007](BLOCKERS.md))
- Fix: Uprising's core contents became ordinary yes/no pool modules (`tech-tiles-choice`, `bene-tleilax-choice`,
  `sardaukar-commanders-choice`, folders `modules/tech-tiles|bene-tleilax|sardaukar-commanders/`), each with
  `when: { expansion }`; steps needing that content use `when: { picked: { <choice-step>: [<module>] } }`. The form no
  longer separates owned from played. The expansion-module mechanism (ADR-006) and the module `name:` field were
  removed (no user left).
- Lesson: `expansion:` means "the box is available"; anything that can be left out of a game is a module, so it can be
  toggled and randomized independently. A module step with a `picked` condition must run after the step it refers
  to (use `after:`), otherwise the condition is still open and the step always shows.
- Known gap: play.yml aids can only test `expansion`, so Rise of Ix / Bloodlines aids show even with their core
  module off.

### LRN-008 — Check a new game against the publisher rulebook PDF, not only the RulesPal page ([BLK-008](BLOCKERS.md))
- Fix: cross-checked Brass: Birmingham with the Roxley rulebook v2018.11 (text extracted with PDFKit): setup wording
  fixed and missing details added (income capped at level 30, beer from several sources, coal distance in links,
  rail-link coal/beer connections), an unsupported claim (Rail Era turn order) removed, in all four languages.
- Lesson: RulesPal text loses icons and notes in boxes ("Note: locations removed from the Draw Deck may still be built
  in"). Ask for or fetch the publisher PDF early and diff the setup and scoring facts against it before translating.

### LRN-009 — `when.picked` uses the id of the step that draws, not the pool id ([BLK-009](BLOCKERS.md))
- Fix: `picked: { zoo-map: [map-a] }` (step `zoo-map` draws from pool `zoo-maps`).
- Lesson: give the drawing step and its pool different ids only when needed, and always key `picked` by the step id.
  Always run the load check: a malformed game is only logged, never shown.

### LRN-010 — Content shared by several expansions: `when: { expansion: [a, b] }` ([BLK-011](BLOCKERS.md))
- Fix: `when.expansion` accepts a list, "any of" ([ADR-010](ADR.md)). Spirit Island: `starting-tokens` setup step,
  the `events` turn step and the beasts / wilds / disease / strife aids use `[branch-and-claw, jagged-earth]`; the
  "without Branch & Claw" bullets / sentences were removed from the `jagged-earth` step and `jagged-earth-events`
  turn step (en/fr/de/es). Expansion ids used by the content are now checked against `game.yml` at load.
- Lesson: when two boxes ship the same component, attach the content to both with a list instead of "without X"
  notes. Any normalization of a condition field goes through the shared helper (`conditionExpansions`), never a
  direct `when.expansion` read in a component.

### LRN-011 — Markdown stripping must not eat meaningful hyphens ([BLK-012](BLOCKERS.md))
- Fix: `stripMarkdown` (exported from `rules.service.ts`) removes hyphens only as syntax: line-leading list markers
  (`^\s*[-*+]\s+`) and runs of 3+ hyphens (horizontal rules, table separators); other `*_`>#|` markers as before.
  Specs: unit tests on `stripMarkdown` and an Azul snippet check (`-1, -1, -2, -2, -2, -3, -3`).
- Lesson: a blanket character class over markdown markers also hits content (negative numbers, "2-player",
  "Jean-Pierre"); strip syntax by position/pattern, not by character.

### LRN-012 — Mage Knight: RulesPal is only a summary; use the Ultimate Edition booklet
- RulesPal's `mage-knight/rulebook` is an ~11k-character condensed summary with no scenarios, no Dummy player and no
  scoring numbers. The full English rulebook + scenario book (Ultimate Edition booklet, base-game rules unchanged)
  was found by web search as a public PDF and read with the PDFKit script; its two-column layout interleaves text, so
  read each scenario block carefully (e.g. Blitz Conquest's "start with 1 Fame" block sits next to Solo Conquest).
- Lesson: when RulesPal only has a summary, say so and fall back to the publisher's full rulebook; check page layout
  when PDF text extraction mixes columns.

### LRN-013 — Quote any inline-mapping value that contains a comma or ": " (fixes BLK-014)
- In YAML flow mappings (`{ title: …, text: … }`), an unquoted comma ends the value and the rest becomes a new key;
  an unquoted `: ` inside a compact value breaks the parse ("Nested mappings are not allowed"). The first case is
  silent: the API loads the game and shows a truncated text.
- Check after writing game files: parse every `*.yml` of the game and list `null` values (node + the `yaml` package
  from `apps/api`); anything other than an intentional `null` is a quoting bug.
- Lesson: in inline mappings, quote every title/name/label containing `,` or `: `, not only the long texts.

### LRN-015 — Stateful automa: `automa.yml` → `flipDeck` ([BLK-013](BLOCKERS.md))
- Fix: generic "flip deck" automa ([ADR-012](ADR.md)): colors, starting deck by color, cards flipped per turn, one
  extra flip per counter of the last card's color, empty deck = end of round, per-round card/counter gains entered by
  the player. Pure simulation in `packages/shared/src/automa.ts` (injectable RNG), specs in
  `apps/api/src/automa/flip-deck.spec.ts`, web `FlipDeckPanel.svelte` (state saved in `AutomaProgress.flip`).
  Mage Knight now has an `automa.yml` (Dummy player) in en/fr/de/es.
- Lessons: keep the deck as counts per color — a weighted random draw equals drawing from a shuffled deck and makes
  the state tiny and serializable. In Svelte 5, never name a prop `state` (it is read as a `$state` store: svelte-check
  errors "Cannot use 'state' as a store").

### LRN-014 — Generating game content: insert text, do not round-trip YAML
- Context: adding 4 Mage Knight expansions × 4 languages (16 scenario modules, Volkare automas) was generated from data
  files with a Node script using the repo's `yaml` package.
- Lesson: `YAML.parseDocument(...).toString()` reflows the existing folded (`>`) scalars and flow maps, rewriting
  untouched lines. Insert generated blocks into the existing text instead (find the block by its key path and
  indentation, splice the rendered lines) and write new files with `YAML.stringify(..., { blockQuote: 'literal' })`.
  Always diff against a backup to check that only additions happened.
- Sources: Mage Knight expansion rulebooks are official PDFs on mageknight.net (Lost Legion and Shades of Tezla have a
  text layer; Krang and the Ultimate Edition expansion booklet are images — OCR with macOS Vision via a Swift script).
