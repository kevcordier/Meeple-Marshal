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

### LRN-016 — Decode HTML entities in BGG texts after XML parsing ([BLK-015](BLOCKERS.md))
- Root cause: BGG writes apostrophes as `&#039;` in collection names and double-encodes them in `thing` link values
  (`&amp;#039;`); `fast-xml-parser` only decodes the five XML entities, so `Aeon&#039;s End` reached the UI.
- Fix: `decodeEntities` in `bgg.client.ts` (numeric decimal/hex references + amp/lt/gt/quot/apos/nbsp, unknown
  entities kept) applied to item names and family/mechanic names. Specs: `decodeEntities`, an `&#039;` name in
  `BggClient.parse`, an `&amp;#039;` family in `parseThings`. Stored libraries are fixed by their next BGG sync.
- Prevention: any new text read from BGG goes through `decodeEntities`.

### LRN-017 — Touch recreated files so Vite drops its stale transform ([BLK-016](BLOCKERS.md))
- Root cause: the watcher missed the delete + recreate of the same path, so Vite kept the cached transform.
- Fix: `touch` the recreated files (or restart `pnpm dev`); check with `curl localhost:5310/src/routes/+page.svelte`.
- Prevention: after moving/recreating route files, verify the served module before trusting a manual check.

### Renaming a table with `drizzle-kit push` (2026-11-30)
- Lesson: push cannot tell a rename from drop + create, and constraint names embed the table name
  (`<table>_<col>_unique`, `<child>_<col>_<table>_id_fk`), so it then wants to re-add them and offers to truncate.
- Do: `ALTER TABLE old RENAME TO new`, rename every `old_*` constraint and the identity sequence by hand in one
  transaction, then `drizzle-kit push` must report "No changes detected".

### LRN-018 — Check file mtimes and running sessions before debugging a flaky failure ([BLK-017](BLOCKERS.md))
- Fix: no code change; the failure disappeared once the other session stopped writing. Edits were re-applied on top of
  its version, never overwritten.
- Lesson: when files change under you (`stat` shows writes you did not make), list the sessions sharing the folder,
  wait until they are idle, re-read the files, then rerun. Parallel sessions touching one domain should use worktrees.

### LRN-019 — Re-read browser state on URL change, and use `reset: false` with `goto` ([BLK-018](BLOCKERS.md))
- Fix: the history page drops `?from=play` after saving (`goto(pathname, { replaceState: true, reset: false })`) and
  the game layout reads the saved session again on every `page.url.href` change (was `pathname` only).
- Lesson: localStorage-derived UI in a layout only refreshes on what its `$effect` reads; change the URL to signal it.
  This SvelteKit version replaced `goto`'s `noScroll` / `keepFocus` with `reset: false`.

### LRN-020 — A list merging several entry types must read each field from every type ([BLK-019](BLOCKERS.md))
- Root cause: `GameBrowser.svelte` read the rank from the `LibraryItem` only (`item.rank`). A supported game outside
  the collection has no `item`; its rank is in `GameSummary.bggRank`, and `asItem()` (used for filters and sort)
  did not copy it.
- Fix: `asItem()` maps `rank: game.bggRank`; the card shows `item?.rank ?? game?.bggRank`.
- Prevention: when a field is added to `GameSummary` or `LibraryItem`, check `asItem()` and the card in
  `GameBrowser.svelte`, which bridge the two types.

### LRN-021 — The seed reuses the expansion row that already holds the fallback slug ([BLK-020](BLOCKERS.md))
- Root cause: `LibraryService.saveCatalogExpansions` found an expansion row only by BGG id or by the game's current
  link (when that link's BGG id was unchanged). When the link pointed elsewhere (an old BGG id) and another row
  already held the fallback slug `<game>-<expansion-id>` (left unlinked by an interrupted seed), it inserted a second
  row with that slug → `games_slug_unique` violation, every seed failing before the orphan clean-up.
- Fix: the lookup also loads the rows with the fallback slugs, and an expansion without BGG id reuses the BGG-less
  expansion row that holds its fallback slug. Test: `library.service.spec.ts` "reuses the expansion row holding the
  fallback slug…".
- Lesson: when a write derives a unique key (slug), the lookup that decides insert vs update must also search by
  that key. The seed is not a single transaction: a failure can leave rows that the next run must tolerate.

### LRN-022 — An admin relation protects its pair both ways ([BLK-022](BLOCKERS.md))
- Fix: `replaceCatalogRelations` (memory and Drizzle) skips a game.yml link when the pair has an admin link in either
  direction; `setRelation` deletes the relation of the pair both ways before inserting. Test:
  `library.service.spec.ts` "sets admin relations both ways…" (also run against PostgreSQL on a scratch database).
- Lesson: `games_relations` is keyed by ordered pair, but a relation is about an unordered pair of games: any rule
  "this link wins over that one" must look at both directions.


### LRN-023 — Defaults copied at parse time must follow translations ([BLK-023](BLOCKERS.md))
- Fix: `translateAutoma` gives a hard version the translated card title when its title was inherited (same as the
  original card title) and no hard title is translated. Test: `automa-deck.spec.ts` "translates hard versions…" and
  "serves the Lost Ruins of Arnak rival…".
- Lesson: a value defaulted from another field during parsing is frozen in the original language; the translation
  overlay must re-apply the default, or the default must be resolved after translation.

### LRN-024 — Deal the most constrained choice first ([BLK-024](BLOCKERS.md))
- Fix: `dealAutoma` deals the variants by ascending number of eligible cards. Test: `automa-deck.spec.ts` "counts deal
  that many random cards in each variant…".
- Lesson: a greedy random assignment over overlapping sets must start with the smallest set; the declaration order
  of the data is not a safe order.

### LRN-025 — Reload a definition whose content depends on a filter ([BLK-025](BLOCKERS.md))
- Fix: `AutomaPanel` reloads the deck definition whenever the expansions change while the automa is not started.
  Checked in the browser (pickers appear / disappear with the Twisted Paths box).
- Lesson: when the server filters a definition by an input (expansions), a "load once" effect is a bug as soon as
  that input can change on the same page; track the input, not just "is it loaded".

### LRN-026 — Check the worktree's base branch before starting ([BLK-026](BLOCKERS.md))
- Fix: the branch had no commit of its own and a clean tree, so it was reset onto `main` (`git reset --hard main`).
- Lesson: `origin/HEAD` points to `master`, which is not the project branch; a new worktree must start from `main`.
  When a worktree looks empty, compare `git merge-base` with `main` before doing anything.

### LRN-027 — RulesPal may only summarise a rulebook; YAML plain scalars with ": " break a game
- Date: 2026-12-03
- Origin: discovery (Star Wars: Rebellion)
- RulesPal: `star-wars-rebellion/rulebook` is a short summary without setup; the full text was in the two linked
  PDFs (Learn to Play + Rules Reference), extracted with the PDFKit script. Check the page length before relying on it.
  The PDF's answer also beat the summary on a fact (*Death Star Plans* needs a direct hit, not a special).
- YAML: `text: The Empire … hidden: the base …` (unquoted, with `: ` inside) made the whole game silently skipped
  ("Nested mappings are not allowed in compact mappings"). Quote one-line texts that contain `: `, or use `>`.

### LRN-028 — Automa texts are plain text ([BLK-028](BLOCKERS.md))
- Fix: removed the `**` from `games/dune-imperium-2020/automa.yml` and the `automa:` part of its fr/de/es files.
- Lesson: setup, play aids and rules are markdown, but automa `intro` and card `text` are not; write them without
  markup (or render them as markdown in `AutomaPanel` first, a generic change).

### LRN-029 — Do not build in a checkout whose dev server is running ([BLK-029](BLOCKERS.md))
- Fix: restart `pnpm dev` (the built `dist` itself was fine: `PORT=3399 node dist/main.js` served the games).
- Lesson: run `pnpm build` / `pnpm test` from a worktree, or stop `pnpm dev` first; to preview a worktree next to a
  running dev server, use other ports (`PORT=3311` for the API, `API_URL=http://localhost:3311` + `--port 5311`
  for the web).

### LRN-030 — Audit fixes ([BLK-030](BLOCKERS.md))
- Fix: reload is admin-only (`requireAdmin`); sign-in links limited to 10 per client IP per 10 minutes, expired
  throttle entries dropped (`TRUST_PROXY` makes Express read the client IP behind a reverse proxy); the library's
  manual selection and favourites are written through `LibraryStore.updateLists(username, change)` (Drizzle:
  transaction + `SELECT … FOR UPDATE`); `gameStats` takes `lowestWins` from score.yml.
- Lesson: every write route needs an explicit auth decision; per-user lists stored as one value must be changed under
  a lock, never read in one request step and written in another; a score rule (`lowestWins`) must reach every place
  that compares scores (ranking and stats).

### LRN-031 — Audit fixes, second batch ([BLK-031](BLOCKERS.md))
- Fix: `BggClient` queues every BGG request of the process (`queued`, `pauseMs` apart; a failure does not stop the
  queue); `AccountService.update` checks the holder again when the save fails (409), and linking the username already
  linked runs the moves again (`moveOwner` is a no-op when nothing is left); `readCookie` returns undefined on a bad
  escape. Also: stats grouping without copying lists, empty `apps/web/src/hooks.ts` deleted, remaining French
  comments and log messages translated (code, `.env.example`).
- Lesson: a rate limit toward a shared third party must be enforced where every caller passes (the client), not
  inside one caller's loop; a multi-step write that cannot be a transaction must be safe to run again.

### LRN-032 — Finish the plumbing of a new stored field (BLK-032)
- Fix: `favorites: string[]` in `StoredLibrary` (+ `emptyLibrary`), `favorites text[] not null default '{}'` in the
  `libraries` table, read by `DrizzleLibraryStore.get`, `Library.favorites` in `@meeple-marshal/shared`, returned by
  `LibraryService.get`. `setManual` accepts any `games` row of kind `game`; picked expansions stay limited to the
  catalogue game's expansions. Existing databases need `pnpm db:push`.
- Lesson: a new stored field goes through type → schema → both stores → shared contract in the same step; build
  before writing the service code that uses it.

### LRN-033 — Image files must not depend on the build machine's modes (BLK-033)
- Fix: `COPY --chown=node games /app/games` in `apps/api/Dockerfile`.
- Lesson: git does not keep read permissions, but `docker build` copies the local working tree with its modes; for a
  non-root container, own (or chmod) what it reads. After a deploy, check the API log line "N game(s) loaded".

### LRN-034 — Close the API to the internet, one instance, views only for known games ([BLK-034](BLOCKERS.md))
- Fix: `docs/DEPLOY-GCP.md`: API deployed with `--ingress internal --max-instances 1`, web with Direct VPC egress
  (`--network default --subnet default --vpc-egress all-traffic`, Private Google Access on the subnet); the `deploy`
  job keeps `--max-instances 1`. The view route moved to `POST /api/games/:id/view` (`LibraryService.recordView`): 404
  unless the id is a `games` row of kind `game` (PopularityModule cannot reach the library store without a cycle).
- Lesson: an IP read from `X-Forwarded-For` is only as trusted as the only path to the service; any in-memory state
  needs the platform to run one process; an anonymous write must be checked against data we already have.

### LRN-035 — Deployed resource names are not renamed with the code ([BLK-035](BLOCKERS.md))
- Fix: `ubc-*` names and the `ubc` image repository back in `ci.yml` and DEPLOY-GCP.md, with a note saying why.
- Lesson: a rename stops at what lives outside the repo; check `gcloud run services list` before changing a name the
  deploy job uses.

### LRN-037 — Run the shared watcher in `pnpm dev` ([BLK-037](BLOCKERS.md))
- Fix: root `dev` runs `@meeple-marshal/shared` `dev` (`tsc --watch`) in parallel with `api` and `web`, after the
  initial build (kept so api/web start on an existing `dist`).
- Lesson: to test HMR, probe with an export, not a comment: Svelte/esbuild strip comments from served modules.

### LRN-037 — Svelte writes `document.title` into the first existing <title> ([BLK-037](BLOCKERS.md))
- Fix: the root layout removes only the fallback `<meta name="description">`, the fallback `<title>` stays.
- Lesson: in Svelte 5 a `<title>` in `<svelte:head>` sets `document.title`, which updates the first `<title>` element
  instead of adding one; never remove a `<title>` the page did not create itself.

### LRN-038 — An unanchored ignore rule hides files in every folder of that name ([BLK-038](BLOCKERS.md))
- Fix: `.gitignore` rule `assets/` → `/assets/` (root folder only); the badge is committed.
- Lesson: a local build proves nothing about untracked files; before a release, check
  `git status --short --ignored apps packages` or build from a clean clone.

### LRN-039 — A store write that reads it subscribes the calling $effect ([BLK-039](BLOCKERS.md))
- Fix: `api.ts` bumps the loading-bar counter inside `untrack(() => loading.count++)`.
- Lesson: `x.count++` reads `$state` too; any shared helper called synchronously from an `$effect` must `untrack`
  its own state updates, or the effect reruns on every change of it (here: each request end restarted the fetch).
  Check the network tab for repeated calls after touching code reachable from an `$effect`.

### LRN-040 — A fixed bottom bar must be cleared by every sticky-bottom element ([BLK-040](BLOCKERS.md))
- Fix: `SetupChecklist.svelte` `.nav` gets `bottom: calc(3.5rem + env(safe-area-inset-bottom))` under 640px.
- Lesson: before adding a fixed bar, grep `position: sticky` / `bottom:` across components and offset each one.

### LRN-041 — Clamp a popup to the screen instead of flipping its side ([BLK-041](BLOCKERS.md))
- Flipping to left-aligned just moved the overflow to the right edge: on a phone a button in the middle of the screen
  has room on neither side. `GameActionsMenu` now measures the popup on open and shifts it right by what it lacks
  (`translate`), so it stays on screen wherever the button is.

### LRN-042 — Validate games on a free port, and wait out the dev watcher's rebuild ([BLK-042](BLOCKERS.md))
- Fix: ran the validation API on another free port (3998) once `apps/api/dist/main.js` was back, started as a
  background task (a server started with `&` inside a one-shot shell call dies with that call).
- Lesson: before the /add-game load check, `lsof -iTCP:<port> -sTCP:LISTEN`; when `pnpm dev` is running, its
  `nest start --watch` rewrites `dist` after any build, so retry once the file exists rather than killing the dev server.

### LRN-043 — Condition a setup choice on player count when one mode forces it ([BLK-043](BLOCKERS.md))
- Root cause: a yes/no pool drawn at random ignores that solo requires one item; `when` fields are ANDed, so a step
  cannot be "picked X OR solo".
- Fix: the choice step got `when: { players: { min: 2 } }`, plus a solo-only goal step. The goal cards then became a
  yes/no module (`modules/goals/`: goal setup after the Supply, starting-card choice after the Reserve, own rules
  chapter), so the base steps no longer depend on the pick.
- Lesson: in /add-game, POST `/setup` with 1 player and no `choices` to see what a random draw gives solo.

### LRN-044 — Automa cards and goal cards decoded from photos ([BLK-044](BLOCKERS.md))
- First a pointer deck (cards named after the physical ones); then the user sent photos of the 11 Automa cards and
  the 9 goal cards. Card texts are generated in all 4 languages from one data table, so the numbers cannot drift
  between translations.
- Reading rotated card photos: find the card's "up" from the printed digits (a 3 turned clockwise looks like "ω"),
  then map image axes to card axes before numbering decks/slots. The HARD cards (+1 food, +1 egg each) and the solo
  rulebook's named goal pairs confirmed the reading and the front/back pairing.
- Still approximated: set-aside card (skip the last card of each app deck: exact), HARD replacement order (random
  among 1–3), easy level (physical cards). Pool items have no `when`, so solo uses a second goal pool without the 2
  incompatible cards. A generic `setAside` option or pool-item `when` would remove these (orchestrator + ADR).

### LRN-045 — Render every game-file text through `md()` ([BLK-045](BLOCKERS.md))
- Root cause: the Automa and round-draw panels printed `intro` and card `text` as plain text (`pre-line`), while setup
  steps, rules and the tie rule already used `{@html md(...)}`; game files use markdown everywhere.
- Fix: `AutomaPanel.svelte` and `RoundDrawPanel.svelte` render them with `md()` in a `.md` block with
  `:global(p)` margins (scoped styles do not reach `{@html}` content). Checked in the browser on Wingspan Pocket.
- Lesson: any new place showing a game-file text should go through `md()`; after swapping a `<p>` for a `<div>`, drop
  the CSS selectors that targeted it (svelte-check reports them as unused).

### LRN-046 — Dropping inherited content in a re-edition ([BLK-049](BLOCKERS.md))
- Fix (ADR-057): `mergeYml` deletes a key set to `null` when the base has it; a blank rule chapter yields no section,
  so a blank file of the same name removes the base's chapter (in every `rules/<lang>/`). Tests in `reprint.spec.ts`.
- Lesson: when a re-edition rewrites most of a file, keep the base's ids where the concept is the same (inherited
  translations still apply), give new ids for new content, and `null` the translation keys of removed ids in each
  `i18n/<lang>.yml`. Lists (steps, categories, actions) are replaced whole, so restate them all.
- Validation trap: a stale API left on port 3999 by an earlier run makes a new one fail with EADDRINUSE while `curl`
  happily reads the old data; check `lsof -iTCP:3999 -sTCP:LISTEN` (or the new log) before trusting the results.

### LRN-047 — Reusing a text in game YAML ([BLK-053](BLOCKERS.md))
- Fix: anchor the scalar, not the mapping: `text: &x >` on the first option, then `{ label: Rabbit, text: *x }`.
- Lesson: never use `<<:` merge keys in game files (no error, the keys are just dropped); after writing translations,
  compare the served texts with the English ones to catch silently untranslated entries.

### LRN-048 — Own port, own kill for the validation API ([BLK-056](BLOCKERS.md))
- Fix: run the validation API on a port nobody else uses (e.g. 3988) and stop it with
  `kill $(lsof -ti tcp:<port> -sTCP:LISTEN)` instead of `pkill -f`.
- Lesson: several sessions may validate games at once from the same checkout; the skill's fixed port 3999 and
  `pkill -f "node apps/api/dist/main"` make them kill and answer for each other (see also BLK-045).
- Skill updated: `.claude/skills/add-game/SKILL.md` step 5 now picks a random port (4000–4999), checks it is free and
  stops the server with `kill $(lsof -ti tcp:<port> -sTCP:LISTEN)`.

### LRN-049 — Whole-table reads: cache once, index links ([BLK-057](BLOCKERS.md))
- Fix: `DrizzleLibraryStore` keeps the `listBggGames` / `listCatalogGames` promises (shared by concurrent requests,
  a failed read is dropped) and clears them after every write to the game rows or their expansion links
  (`upsertGames`, `linkExpansions`, `detachCatalog`, `deleteOrphanExpansions`). `hydrate` groups the tag, mechanic,
  category, family, text and expansion rows by id (`groupBy`) instead of a `filter` per game. Same JSON as before,
  checked on the local database.
- Lesson: a request that reads a whole table must not rebuild it per request on a 512 MiB, single-instance Cloud Run
  service; an OOM there is a full outage (503) until the restart. Watch `heap out of memory` in the API logs.
  Writes made outside the API process (`pnpm db:seed`) are seen after the next API restart only.

### LRN-050 — Measure the idle heap before blaming a request ([BLK-058](BLOCKERS.md))
- Fix: `RulesService` builds an index on the first search of a game and language and keeps the `MAX_INDEXES` (20)
  most recently used. Live heap at idle: 258 MB → 99 MB (local, prod heap limit).
- Lesson: BLK-057 was fixed from the requests seen around the crashes, without measuring; the cache was useful but
  not the cause. Before an OOM fix, run the built API with `--max-old-space-size=256 --expose-gc`, read the live heap
  after `gc()` at idle, and take a heap snapshot (`v8.writeHeapSnapshot`) to see what holds it. Anything built per
  game at start-up grows with the catalogue: build it on demand and bound it.
- Tooling added (2026-12-10): `docker compose --profile app up -d --build` now runs with the Cloud Run limits and
  `pnpm db:pull-prod-games` copies the production game tables into the dev database. With both, v0.9.1 crashes
  locally with the production OOM; the fix holds at ~128 MiB under the same load. Production is PostgreSQL 18: dump
  with `postgres:18` tools (an older `pg_dump` refuses).

### LRN-051 — Read only what the response uses ([BLK-059](BLOCKERS.md))
- Fix: `LibraryStore.findGames(query, light)`; light skips the expansion links and rows and the BGG categories and
  families (4 queries instead of 13). Used by `LibraryService.get` (library page, picker, picker options) and
  `items`, which only build `toLibraryItem`. Same JSON (en, fr) on the production data with a 467-game library.
- Result (Docker, Cloud Run limits): 11 → 22–24 req/s, p50 ~900 → ~400 ms at 10 concurrent requests; heap peak at 30
  concurrent requests 262 → 223 MB (limit 256).
- Lesson: a generic "hydrate everything" read is fine for one game page, not for a list of hundreds. What remains is
  drizzle building `inArray` with hundreds of parameters (~22% CPU) and postgres.js decoding rows; next lever if
  needed: a single array parameter (`= any($1)`) and selecting only the columns a list needs.

### LRN-052 — An expansion's `players` widens the allowed counts ([BLK-060](BLOCKERS.md), ADR-063)
- Fix: `game.yml` `expansions[].players` is now parsed (the schema silently dropped it), exposed on the shared
  `Expansion` type, and combined by the shared `playerRange(game, expansions)` (lowest min, highest max over the
  selected expansions). Used by the setup service, the game form, the score sheet and the play form "add player".
- The value comes from the game folder, not from the expansion's `games` row: those columns hold BGG data, which a
  sync would overwrite and which would widen the range for expansions that never declared it.
- Lesson: a YAML field documented by example (Everdell's Bellfaire) is not proof it is read: zod objects strip
  unknown keys silently. Check the schema before relying on a field.
