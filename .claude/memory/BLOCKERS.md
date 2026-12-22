# BLOCKERS — Bugs and blockers log

> As soon as a bug or blocker shows up, log it here, before looking for the fix.
> Once fixed: status "resolved" + link to the matching LEARNINGS.md entry.

## Template

```
### BLK-001 — <one-line symptom>
- Date: YYYY-MM-DD
- Domain: Catalogue | Library | Preparation | Companion | Scores | Cross-cutting
- Status: open | in progress | resolved (→ LRN-XXX)
- Symptom: what is observed (error message, command)
- Reproduction: minimal steps
- Leads: hypotheses tested
```

## Blockers

### BLK-003 — BoardGameGeek cannot be read from the agent environment
- Date: 2026-11-28
- Domain: Catalogue
- Status: open
- Symptom: while filling game facts for `lost-ruins-of-arnak`: `xmlapi2/thing?id=312484` → 401 Unauthorized
  (the XML API needs `BGG_API_TOKEN`, not set in the environment nor in `.env`); the game page and its `/credits`
  page → 403 Forbidden for automated fetches.
- Reproduction: fetch `https://boardgamegeek.com/boardgame/312484/lost-ruins-of-arnak/credits` from the agent.
- Leads: provide `BGG_API_TOKEN` and read `xmlapi2/thing` (links `boardgamedesigner`, `boardgamedeveloper`,
  `boardgameartist`, `boardgamepublisher`); meanwhile the publisher's page was used (designer, release, publisher
  only), so developers and artists of Arnak are still missing. Affects the `add-game` skill too.
- Workaround (2026-11-28): the user pasted the BGG credits page; Arnak facts are now complete from it. The
  `add-game` skill asks the user for the same paste when BGG is unreachable. Stays open until `BGG_API_TOKEN` is
  configured and the XML API is used.

### BLK-001 — `bgg.client.spec.ts` expects a French error message
- Date: 2026-11-28
- Domain: Library
- Status: resolved (→ LRN-001)
- Symptom: `pnpm test` fails: `BggClient.parse > signale un utilisateur inconnu` expects `/Utilisateur BGG inconnu/`
  but the client now throws `Unknown BGG user: personne`.
- Reproduction: `pnpm --filter api test`
- Leads: the client message was translated to English (English-only rule) but the spec was not updated; the spec
  title is still in French too.

### BLK-002 — API e2e tests depend on a game that no longer exists
- Date: 2026-11-28
- Domain: Catalogue
- Status: resolved (see LRN-006)
- Symptom: `pnpm --filter api test:e2e`: 7 of 8 tests fail (`expected [ 'lost-ruins-of-arnak' ] to include
  'marchands-de-brume'`, then 404 on every `/api/games/marchands-de-brume/...` route).
- Reproduction: `pnpm --filter api test:e2e`
- Leads: the e2e suite reads the real `games/` folder, where `marchands-de-brume` is gone. Options: a dedicated
  fixture games folder via `GAMES_DIR` (decouples tests from content), or retarget the tests to
  `lost-ruins-of-arnak`. Test titles are also still in French.
- Update 2026-11-28: still failing the same way after the slug rename (ADR-005); the only real game is now
  `lost-ruins-of-arnak-2020`, which the passing play-history test already uses.

### BLK-003 — `players` range cannot exclude a count (Dune: Imperium – Uprising: 1–4 or 6, never 5)
- Date: 2026-11-28
- Domain: Catalogue (game file format)
- Status: open
- Symptom: `players: { min: 1, max: 6 }` lets the app offer a 5-player game, which Uprising does not support.
- Leads: generic format extension, e.g. an optional `players.exclude: [5]` (or a list of allowed counts) in
  `game.yml`, honoured by the player picker and the random game picker. Cross-domain → orchestrator + ADR.

### BLK-004 — Play aids cannot depend on a chosen module
- Date: 2026-11-28
- Domain: Catalogue (game file format) / Play page
- Status: open
- Symptom: `play.yml` `when: { picked: … }` is accepted but the Play page calls `matches()` without the setup
  picks, so the condition is ignored and the aid always shows. Uprising's "Take a contract" (CHOAM) aid was
  removed for that reason; the info stays in the module's rules.
- Leads: pass the session's setup picks to `matches()` in `GameInProgress.svelte`, or allow `modules/<id>/play.yml`
  merged when the module is in play. Cross-domain → orchestrator + ADR.

### BLK-005 — One malformed translation file silently drops the whole game
- Date: 2026-11-28
- Domain: Catalogue
- Status: resolved (see LRN-004)
- Symptom: after adding Rise of Ix, `dune-imperium-uprising-2023` vanished from `/api/games`; API log:
  `ignoré : i18n/fr.yml : ✖ Invalid input: expected string, received object` (`expansions.rise-of-ix` written as
  `{ name: … }` instead of a plain string).

### BLK-006 — A `when` condition cannot require two expansions at once
- Date: 2026-11-28
- Domain: Catalogue (game file format)
- Status: open
- Symptom: Bloodlines + Rise of Ix changes where Sardaukar Commanders go, but `when.expansion` takes a single id, so
  the Ix variant is written as a "With Rise of Ix: …" sentence inside the Bloodlines step (shown even without Ix).
  Same pattern in rules chapters. Workaround used: module steps (a module + an expansion is expressible).
- Leads: let `when.expansion` accept a list (all required), in shared `matches()` and the API schema; orchestrator + ADR.

### BLK-007 — Unchecking an expansion's core content hid its other modules (Tech Module needed the Sardaukar Commanders)
- Date: 2026-11-29
- Domain: Catalogue (game file format) + web (game form)
- Status: resolved → [LRN-007](LEARNINGS.md)
- Symptom: with ADR-006, an expansion's core module was active iff the expansion was "played"; the form's "core
  content" checkbox toggled the played list, so unchecking Bloodlines' Sardaukar Commanders also removed the Tech
  Module (and the Bloodlines Leaders), which are independent in the real game.

### BLK-008 — Brass: Birmingham setup said removed-card locations were "not used"
- Date: 2026-11-29
- Domain: Catalogue (game content)
- Status: resolved → [LRN-008](LEARNINGS.md)
- Symptom: the 2/3-player setup steps (en/fr/de/es) said the blue/teal locations are not used, while the official
  rulebook (v2018.11) only removes their cards from the deck: these locations can still be built in. Written from the
  RulesPal text, before the publisher PDF was available.

### BLK-009 — Ark Nova skipped at load: `picked` keyed by pool id
- Date: 2026-11-29
- Domain: Catalogue (game content)
- Status: resolved → [LRN-009](LEARNINGS.md)
- Symptom: `games/ark-nova-2021` ignored by the API ("the step map-a-enclosure depends on zoo-maps, which is not a
  previous step"): the condition was written `picked: { zoo-maps: [...] }` (pool id) instead of the step id.

### BLK-010 — No team score for cooperative games
- Date: 2026-11-29
- Domain: Catalogue (game format) / Scoring
- Status: open (workaround in place)
- Symptom: Spirit Island's optional score is shared by the whole group and some values depend on the outcome
  (5 × or 2 × difficulty, 2 or 1 point per Invader card). `score.yml` only has per-player categories with fixed
  multipliers, so the same values must be entered for every player, already computed (explained in hints).
  A generic extension (e.g. `cooperative: true` with a single team column and a win/loss flag) would need the
  orchestrator and an ADR.

### BLK-011 — A `when` condition cannot target "expansion A or expansion B"
- Date: 2026-11-29
- Domain: Catalogue (game format) — shared `matches`, API schema, web GameConfigForm
- Status: resolved → [LRN-010](LEARNINGS.md), [ADR-010](ADR.md)
- Symptom: in Spirit Island, both Branch & Claw and Jagged Earth bring the Event deck and the Beasts/Wilds/Disease/
  Strife tokens. `when.expansion` takes a single id, so shared content (starting tokens step, token play aids) is
  attached to `branch-and-claw`, and the `jagged-earth` step/turn step carry a "without Branch & Claw" note. Owners
  of Jagged Earth alone do not get the four token play aids. Generic fix proposal: `expansion: id | id[]` (any of),
  via the orchestrator with an ADR.

### BLK-012 — Rule search snippets drop minus signs and hyphens
- Date: 2026-11-29
- Domain: Rules (API) — `apps/api/src/rules/rules.service.ts` (plain-text extraction, `.replace(/[*_`>#|-]+/g, ' ')`)
- Status: resolved → [LRN-011](LEARNINGS.md)
- Symptom: the snippet for Azul's "Floor penalties" shows "1, 1, 2, 2, 2, 3, 3 (up to 14 in total)" instead of
  "-1, -1, -2…": every `-` is stripped along with markdown markers, so negative numbers and hyphenated words
  ("2-player") are wrong in snippets. Fix idea: strip only list markers (`^\s*[-*+]\s`) and table/rule lines, not
  every hyphen; add a spec.

### BLK-013 — `automa.yml` cannot express Mage Knight's Dummy player
- Date: 2026-11-30
- Domain: Catalogue (game format) / Solo (automa deck: `automa.yml`, `AutomaController`, web `AutomaPanel`)
- Status: resolved → [LRN-015](LEARNINGS.md), [ADR-012](ADR.md) (the `play.yml` / `picked` point below stays open)
- Symptom: the automa format is a fixed deck of text cards drawn one by one (optionally reshuffled). Mage Knight's
  Dummy player is a **stateful** deck: it starts with 16 cards (4 per color) and 3 crystals (hero-dependent colors),
  flips 3 cards per turn plus 1 per crystal matching the last card's color, announces the End of the Round when its
  deck is empty, and gains 1 Advanced Action card (deck grows) and 1 crystal (any color, no cap) every new round.
  A static card deck would be misleading, so no `automa.yml` was written: the Dummy procedure is in the setup
  (`dummy`, `solo-skills`, scenario module steps), the play aids (`dummy-new-round`, `dummy-turn`) and the rules
  (`06-dummy-player.md`). Generic fix proposal: an optional stateful automa kind ("flip deck": deck composition by
  color, counters, per-turn flip rule, per-round additions entered by the player), via the orchestrator with an ADR.
- Also: `play.yml` conditions cannot target a setup pick (`picked`), so the Dummy play aids use
  `players: { max: 3 }` (shown in 2-3 player competitive games too, titled "solo and cooperative").

### BLK-014 — Unquoted comma in a flow-mapping title silently truncates translated text
- Date: 2026-11-30
- Domain: Catalogue (game files, i18n)
- Status: resolved (→ LRN-013)
- Symptom: Catan, Cities & Knights module, fr/de/es: `ck-players: { title: Chevaliers, remparts et classeur, text: … }`
  is parsed as `title: "Chevaliers"` plus an extra key `remparts et classeur: null`. The setup showed the step titled
  "Chevaliers" only. No API warning: the extra key is not reported as an unknown translation id.
- Reproduction: any `{ title: A, B, text: "…" }` inline mapping in `i18n/<lang>.yml`.
- Leads: found by walking every parsed YAML file for `null` values (only the intentional `bggId: null` remained after
  the fix).

### BLK-015 — BGG names keep numeric HTML entities (`Aeon&#039;s End`)
- Date: 2026-11-30
- Domain: Library
- Status: resolved (→ [LRN-016](LEARNINGS.md))
- Symptom: after a BGG sync, `bgg_items.name` holds `Aeon&#039;s End`; the picker and library show the raw entity.
- Reproduction: sync `frisoty`, `select name from bgg_items where name like '%&#%'`.
- Leads: the collection XML double-encodes the apostrophe; `fast-xml-parser` decodes `&amp;` but leaves the numeric
  entity. Pre-existing (collection parser not changed by ADR-014); may also affect family/mechanic names. Fix by
  decoding numeric/HTML entities in `BggClient` (parser `htmlEntities` option or a decode step), with a spec.

### BLK-016 — Vite dev server keeps serving a moved-then-recreated route file
- Date: 2026-11-30
- Domain: Web
- Status: resolved (→ [LRN-017](LEARNINGS.md))
- Symptom: after `git mv routes/+page.svelte lib/components/GameBrowser.svelte` and writing a new `+page.svelte`, the
  running dev server still served the old page (old title, username form on `/`).
- Reproduction: move a route file away and recreate it at the same path while `pnpm dev` runs.

### BLK-017 — Specs fail while another session edits the same files
- Date: 2026-11-30
- Domain: Library (process)
- Status: resolved (→ [LRN-018](LEARNINGS.md))
- Symptom: new `AccountService` specs saw an empty library after a claim; the same specs passed unchanged a minute
  later. Another Claude session working in the same checkout (BGG import ids) was rewriting
  `library.service.ts` / `library.store.ts` between two runs.
- Reproduction: two sessions writing `apps/api/src/library/*` in the same folder at the same time.

### BLK-018 — "Continue the game" still shown after logging the ended game
- Date: 2026-11-30
- Domain: Scores & stats / In-game companion (web)
- Status: resolved (→ [LRN-019](LEARNINGS.md))
- Symptom: browser test of a BGG-only game: after "Save this play" on `/games/<id>/history?from=play`, the session
  was cleared but the header button still read "Continue the game". A first fix with
  `goto(..., { noScroll, keepFocus })` threw `goto_options_removed`.
- Reproduction: play a game without score sheet → End → Log the play → Save.

### BLK-019 — BGG rank shown on a supported game's page but not on its card in the game list
- Date: 2026-11-30
- Domain: Catalogue (web)
- Status: resolved (→ [LRN-020](LEARNINGS.md))
- Symptom: Ark Nova shows "BGG rank #…" on `/games/ark-nova-2021` but not on its card in the game list, and the
  default "BGG rank" sort puts it at the end with the unranked games.
- Reproduction: open the game list with a supported game that is not in the user's collection.

### BLK-020 — `pnpm db:seed` fails: duplicate slug for an expansion without BGG id
- Date: 2026-12-01
- Domain: Library (API, catalogue seed)
- Status: resolved (→ [LRN-021](LEARNINGS.md))
- Symptom: `pnpm db:seed` → `DrizzleQueryError … duplicate key value violates unique constraint "games_slug_unique"`,
  `Key (slug)=(dune-imperium-uprising-2023-bloodlines) already exists`.
- Reproduction (dev database): Dune Uprising's `bloodlines` link points to row 206 (BGG 426129, from an older
  game.yml that gave Bloodlines this BGG id); row 236 already holds the fallback slug
  `dune-imperium-uprising-2023-bloodlines` (no BGG id, linked to nothing). `game.yml` lists Bloodlines without BGG id.
- Leads: `saveCatalogExpansions` looks for an existing expansion row by BGG id or by the current link (only when the
  link's BGG id is unchanged); it never looks at the fallback slug, so it inserts a second row with that slug.
  The orphan clean-up (`deleteOrphanExpansions`) runs last and is never reached. Row 236 was most likely left by an
  earlier seed that failed after writing the expansion rows (the seed is not one transaction).

### BLK-021 — No "without expansion" condition for content replaced by an expansion
- Date: 2026-12-01
- Domain: Preparation | Companion
- Status: open (worked around, no code change)
- Symptom: FlipToons combined with FlipToons: Season 2 replaces base setup steps (7 price cards, 7-card market,
  random starting decks) and the 2-player cleanup rule; `when:` can only require an expansion, not exclude one.
  Likewise `players` is one range per game (1–4 per box, 8 when combined) and play aids cannot use `picked`
  (Big Button 2 reset card).
- Workaround: base steps stay unconditional, followed by "With Season 2: instead…" steps; players set to 1–8 with a
  comment; the Market reset action says "only with the Market reset card".
- Possible generic extension: `when: { notExpansion: <slug> }` (or `expansion: { not: … }`) and expansion-specific
  player ranges — to be planned through the orchestrator if more games need it.

### BLK-022 — A reseed re-adds a game.yml relation next to an admin relation set the other way
- Date: 2026-12-01
- Domain: Library
- Status: resolved → [LRN-022](LEARNINGS.md)
- Symptom: found by the new spec while adding admin relations (ADR-038): an admin link `B → A` and a game.yml link
  `A → B` are two different ordered pairs, so `replaceCatalogRelations` inserted the game.yml one again and the page
  showed two relations for the same two games.


### BLK-023 — Translated automa card kept the English title in its hard version
- Date: 2026-12-01
- Domain: Games
- Status: resolved → [LRN-023](LEARNINGS.md)
- Symptom: found by the new `automa-deck.spec.ts` while adding the Arnak rival (ADR-040): the schema fills a hard
  version's missing title with the card's title at parse time, so in French a red tile showed "Buy an item".

### BLK-024 — Random variant deal gave fewer purple cards than asked
- Date: 2026-12-01
- Domain: Automa
- Status: resolved → [LRN-024](LEARNINGS.md)
- Symptom: found by `automa-deck.spec.ts` while adding Twisted Paths purple tiles (ADR-040): with red on 3 cards and
  purple on 2 of them, `counts=red:1,purple:2` could deal 1 purple, red having taken a card only purple-eligible ones
  shared.

### BLK-025 — Automa options did not follow the expansions ticked on the Solo tab
- Date: 2026-12-01
- Domain: Web
- Status: resolved → [LRN-025](LEARNINGS.md)
- Symptom: found in the browser while adding the rival objectives (ADR-041): ticking Twisted Paths did not show the
  purple-tile picker nor the objectives until the opponent was changed — the deck definition was loaded only once.

### BLK-026 — Session worktree created from an empty `master`
- Date: 2026-12-03
- Domain: Cross-cutting
- Status: resolved → [LRN-026](LEARNINGS.md)
- Symptom: the `add-game` session worktree only held `LICENSE`: its branch came from `master` (unrelated "Initial
  commit"), while the project lives on `main`. `games/` did not exist.

### BLK-028 — Dune: Imperium automa texts showed markdown asterisks
- Date: 2026-12-01
- Domain: Game content
- Status: resolved → [LRN-028](LEARNINGS.md)
- Symptom: found in the browser (Solo tab, fr): the House Hagal intro showed `**épées**` literally; card texts used
  `**Swords: N**` too. `AutomaPanel` renders automa `intro` and card `text` as plain text, unlike setup / aids / rules.

### BLK-029 — `pnpm build` during `pnpm dev` takes the API down
- Date: 2026-12-03
- Domain: Tooling
- Status: resolved → [LRN-029](LEARNINGS.md)
- Symptom: after `pnpm build` in the checkout where `pnpm dev` was running, the web on :5310 answered 502: `nest build`
  rewrote `apps/api/dist`, the API run by `nest start --watch` stopped, and touching a source file did not restart it.

### BLK-030 — Audit 2026-12-04: open reload route, unthrottled sign-in mails, lost library updates, wrong best scores
- Date: 2026-12-04
- Domain: Library, Auth, Plays
- Status: resolved → [LRN-030](LEARNINGS.md)
- Symptom (repo audit): `POST /api/games/reload` had no auth (anyone could make the API re-read every game file
  synchronously); `POST /api/auth/link` mailed any number of different addresses and its throttle map never shrank;
  two concurrent favourite / manual updates of a library lost one of them (read whole list, write whole list); play
  stats kept the highest score as "best" even for `lowestWins` games (The Crew).

### BLK-031 — Audit 2026-12-04 (2): BGG rate limit across syncs, half-done username claims, bad cookie = 500
- Date: 2026-12-04
- Domain: Library, Account, Auth
- Status: resolved → [LRN-031](LEARNINGS.md)
- Symptom (repo audit): the 1 s pause between BGG requests only held inside one sync, so concurrent syncs hit BGG's
  rate limit (429, then `bggTimeout`); two accounts linking the same BGG username at once got a raw 500 (unique
  index) instead of 409, and a claim whose data move failed halfway could not be completed (same username = no move);
  a session cookie with a bad `%` escape made `decodeURIComponent` throw (500 on every route).

### BLK-032 — Unfinished library `favorites` and BGG-only manual games break the build
- Date: 2026-12-04
- Domain: Library
- Status: resolved → [LRN-032](LEARNINGS.md)
- Symptom: `pnpm build` failed with 9 TypeScript errors: the service, both stores and the specs used `favorites`, but
  `StoredLibrary`, the `libraries` table and the shared `Library` had no such field. Once it compiled, 2 specs failed:
  `setManual` still rejected games only known from BGG (no catalogue data).

### BLK-033 — Cloud Run API loads only 10 of 21 games (EACCES)
- Date: 2026-12-04
- Domain: Deployment
- Status: resolved → [LRN-033](LEARNINGS.md)
- Symptom: on Cloud Run, `GamesService` logged `skipped: EACCES: permission denied` for 11 games; `/api/games`
  returned 10 games. 36 files in the local `games/` had mode 600, copied as-is into the image owned by root, and the
  container runs as `node`.

### BLK-034 — Audit 2026-12-05: spoofable client IP, API assumes one instance, open popularity writes
- Date: 2026-12-05
- Domain: Deployment, Auth, Popularity
- Status: resolved → [LRN-034](LEARNINGS.md)
- Symptom (repo audit): the Cloud Run API was public, so a direct call with a forged `X-Forwarded-For` set the client
  IP read with `TRUST_PROXY=2` and dodged the sign-in link limit per IP; Cloud Run could start a second API instance
  while the throttles, the BGG queue and the BGG import jobs live in process memory (import polls answering 404,
  limits doubled); `POST /api/popularity/:id/view` recorded any well-formed id, so a script could fill `game_events`
  with made-up ids that every `GET /api/popularity` then returned.

### BLK-035 — Rename pointed the deploy job at Cloud Run services that do not exist
- Date: 2026-12-05
- Domain: Deployment
- Status: resolved → [LRN-035](LEARNINGS.md)
- Symptom: after the MeepleMarshal rename, `ci.yml` and DEPLOY-GCP.md used `meeple-marshal-api/web/compact-popularity`
  and the `meeple-marshal` image repository, while the live resources are `ubc-*` and `ubc`.
  `gcloud run services update meeple-marshal-web` answered "could not be found"; the next release would have created
  empty services (no env vars or secrets) and failed on the job update.

### BLK-036 — Client IP behind the VPC path unknown (TRUST_PROXY unchecked)
- Date: 2026-12-05
- Domain: Deployment, Auth
- Status: open
- Symptom: since the web reaches the internal-only API through Direct VPC egress, the `X-Forwarded-For` chain may
  have changed, and the API logged no client IP, so `TRUST_PROXY=2` could not be checked (DEPLOY-GCP.md asked for a
  log line that did not exist). A wrong hop count makes every visitor share one sign-in link limit per IP.
- In progress: a TEMPORARY log line in `AuthController.link` (client ip + raw `x-forwarded-for`); to remove once
  `TRUST_PROXY` is confirmed or corrected.

### BLK-037 — `pnpm dev` did not rebuild `packages/shared` on change
- Date: 2026-12-05
- Domain: Tooling
- Status: resolved → [LRN-037](LEARNINGS.md)
- Symptom: edits did not show up while `pnpm dev` was running. Vite HMR on `apps/web/src` worked; the root `dev`
  script built `shared` once and then ran only `api` and `web`, so `packages/shared/src` changes never reached `dist`.

### BLK-037 — Empty document title on the home page after removing the fallback <title>
- Date: 2026-12-05
- Domain: Web
- Status: resolved ([LRN-037](LEARNINGS.md))
- Symptom: removing the `<title>` injected by `hooks.server.ts` once mounted left `document.title` empty.

### BLK-038 — CI build failed: BGG badge asset never committed
- Date: 2026-12-05
- Domain: Web, CI
- Status: resolved ([LRN-038](LEARNINGS.md))
- Symptom: `pnpm build` failed in CI (main and the v0.0.3 release, deploy skipped): Rolldown could not resolve
  `#lib/assets/powered-by-bgg.png`. Local builds passed because the file existed on disk.

### BLK-039 — Prod down: home page fetched `/api/library/<owner>` in an endless loop
- Date: 2026-12-05
- Domain: Web
- Status: resolved ([LRN-039](LEARNINGS.md))
- Symptom: since ubc-web-00007 (v0.0.4), any visitor with an owner (signed in or BGG username) sent ~250 req/min to
  `/api/library/@me` from the home page; the web service queued them (17 s latency), other API calls (`/api/games`)
  took ~15 s and the page stayed blank / errored.

### BLK-040 — Setup step buttons hidden under the mobile tab bar
- Date: 2026-12-05
- Domain: Web
- Status: resolved ([LRN-040](LEARNINGS.md))
- Symptom: under 640px the new fixed bottom tab bar (`+layout.svelte`, z-index 10) covered the sticky Previous/Next
  bar of `SetupChecklist.svelte` (`bottom: 0.5rem`, z-index 1) while scrolling a setup. Found in code review.

### BLK-041 — Game "⋮" menu cut off on the left on phones
- Date: 2026-12-05
- Domain: Web
- Status: resolved ([LRN-041](LEARNINGS.md))
- Symptom: on the game page (375px) the `GameActionsMenu` popup, right-aligned on its button and 15rem wide, started
  off screen on the left ("☆ Ajouter aux favoris" cut). Reported by the user with a screenshot.

### BLK-042 — Game validation server could not start (port taken, dist rebuilt under it)
- Date: 2026-12-05
- Domain: Tooling
- Status: resolved ([LRN-042](LEARNINGS.md))
- Symptom: during /add-game, `node apps/api/dist/main` on port 3999 failed with EADDRINUSE (a running
  `nest start --watch` API held it), then failed with "Cannot find module dist/main" while that watcher rebuilt `dist`.

### BLK-043 — Wingspan Pocket solo setup could draw the standard game (no goal cards)
- Date: 2026-12-06
- Domain: Preparation (game data)
- Status: resolved ([LRN-043](LEARNINGS.md))
- Symptom: during /add-game, `POST /setup` with 1 player and seed 1 drew `no-goals` from the standard/advanced pool:
  the goal step vanished while the solo step said goal cards are mandatory against the Automa.

### BLK-044 — Automa cards that are icon-only, with a set-aside card per shuffle
- Date: 2026-12-06
- Domain: Catalogue (game format)
- Status: resolved (→ [LRN-044](LEARNINGS.md)): card data decoded from the user's photos; set-aside card via the new `setAside` option (ADR-054)
- Symptom: Wingspan Pocket's 11 Automa cards carry only icons (Supply slot, food cost, bird pick, arrow, eggs) that
  no source lists, and the solo rules set one unseen card aside at each shuffle and swap cards 1, then 1–2, then
  1–3 for HARD ones. `automa.yml` needs card text and has no set-aside or ordered-replacement option.

### BLK-045 — Game validation queried another session's API (silent 404)
- Date: 2026-12-06
- Domain: Tooling
- Status: resolved ([LRN-045](LEARNINGS.md))
- Symptom: during /add-game (7 Wonders Duel), `GET /api/games/7-wonders-duel-2015` returned `gameNotFound` and the
  listing had 36 games, although the log said 37 loaded. Another session's validation API (started earlier) held port
  3999, so the new server died with EADDRINUSE and curl hit the older process.

### BLK-045 — Automa intro and card texts shown as raw markdown
- Date: 2026-12-06
- Domain: Web (Companion)
- Status: resolved ([LRN-045](LEARNINGS.md))
- Symptom: in the Automa panel, `**bold**` shows with its asterisks (Wingspan Pocket intro, reported by the user with a
  screenshot; also Arnak, Dune, Mage Knight texts). `AutomaPanel.svelte` and `RoundDrawPanel.svelte` print `intro` and
  card `text` as plain text with `white-space: pre-line`, so wrapped YAML lines also break mid-sentence.

### BLK-046 — Scythe: score rates depend on another value (popularity tier)
- Date: 2026-12-06
- Domain: Catalogue (game format)
- Status: open (worked around in data, no code change)
- Symptom: Scythe pays stars, territories and resource pairs at $3/4/5, $2/3/4 and $1/2/3 depending on each player's
  popularity (0–6 / 7–12 / 13–18). `score.yml` multipliers and tables read one category only, so the columns are
  entered in coins and the hints give the rates. Also approximated: the Automa's Scheme I → II switch (physical,
  restart the deck) and removing card 4 with both Fenris mod types (setup text says to skip it).
  A generic "rate from another category" option would fix the scoring (orchestrator + ADR).

### BLK-047 — Arkham Horror LCG: a random draw can pick two versions of one investigator
- Date: 2026-12-06
- Domain: Catalogue (game format)
- Status: open (worked around in data, no code change)
- Symptom: the investigators pool holds several versions of the same investigator (Tommy Muldoon, Carolyn Fern, Marie
  Lambeau: expansion version + 2026 Investigator Deck), and the rules forbid two investigators with the same name in
  one game. `choose: { pool, perPlayer }` has no "unique by name/group" option, so a random draw may deal both; the
  `expansion-cards` setup step says so. A generic pool-item `group` (at most one item per group drawn) would fix it
  (orchestrator + ADR).

### BLK-048 — Concordia Solitaria: the solo opponent reacts to the card played, with dice
- Date: 2026-12-06
- Domain: Catalogue (game format)
- Status: open — format available (ADR-056, `reactions` + `dice`); waiting for the real die faces to write
  `games/concordia-2013/automa.yml`
- Symptom: Solitaria's Contrarius has no deck of its own: after each turn it carries out the reaction printed on the
  card the player just played, often with one of 4 custom dice (Architect, Tribune/Colonist, Mercator,
  Senator/Consul). `automa.yml` only knows a shuffled card deck or a flip deck, so it cannot model a reaction chosen
  by the player's card nor a die roll. No `automa.yml` was written: the reactions are `play.yml` actions tagged
  "Contrarius" (solo + Solitaria only) and a rules chapter. A generic "reaction table" automa (the player picks the
  card they played; optional dice with labelled faces) would fix it (orchestrator + ADR). The die faces are not in
  the sources read, so they would need the physical dice or the publisher's component list.

### BLK-049 — A re-edition could not drop inherited rule chapters nor translation keys
- Date: 2026-12-06
- Domain: Catalogue (game format)
- Status: resolved — [LRN-046](LEARNINGS.md), ADR-057
- Symptom: Great Western Trail: Second Edition as `reprintOf: great-western-trail-2016` kept the 1E chapters
  `07-rails-to-the-north.md` / `08-super-power.md` (an empty override still gave an empty section) and the 1E
  translation keys of removed ids (`super-power`, `teepee`…) raised "id inconnu" warnings, as `key: null` was kept as
  a null value.

### BLK-050 — Great Western Trail 2E: Sam's card faces are not in the solo booklet
- Date: 2026-12-06
- Domain: Catalogue (game content)
- Status: open — needs photos or a list of the 15 physical cards
- Symptom: the "Lonely Are the Brave" booklet maps card numbers to actions, but the herder steps of cards #1-#9, which
  of the two variable movements cards #10-#12, #14, #15 use, which hiring priority is #1 or #2 and which engine
  movement #5, #6, #12 show are printed only as icons. `automa.yml` describes each action and refers the player to the
  physical card for the movement (agreed with the user).

### BLK-051 — Automa deck: no way to remove cards per difficulty
- Date: 2026-12-06
- Domain: Catalogue (game format)
- Status: open — possible generic extension (orchestrator + ADR): cards dropped by a difficulty option
- Symptom: GWT 2E's easy level removes Sam's cards #13-#15. `difficulty.variants` only swaps card texts and `when`
  has no difficulty condition, so the intro and a setup step ask the player to skip these cards (the reshuffle comes
  3 cards later than with the physical deck).

### BLK-052 — Great Western Trail 2E: Rails to the North (Second Edition) rulebook not available
- Date: 2026-12-06
- Domain: Catalogue (game content)
- Status: open — waiting for the 2E expansion rulebook
- Symptom: only the 2018 first-edition expansion rulebook could be read. As agreed with the user, the 2E expansion
  content follows it, with 2E-changed counts left generic (medium towns, station masters, new buildings) and a note in
  the chapter; Sam's expansion cards, building 13 and the new objectives are not described.

### BLK-053 — YAML merge keys silently ignored in game files
- Date: 2026-12-06
- Domain: Catalogue (game content)
- Status: resolved — see [LRN-047](LEARNINGS.md)
- Symptom: in `games/root-2018/i18n/fr.yml`, automa options written as `{ <<: *fr-x, label: … }` loaded without any
  warning but showed the English text: the loader does not apply `<<` merge keys.

### BLK-054 — `release` skill stages a git-ignored file
- Date: 2026-12-07
- Domain: Tooling (skills)
- Status: open
- Symptom: step 6 of `.claude/skills/release/SKILL.md` runs `git add … .claude/memory/EVALS.md`, but `EVALS.md` is
  ignored by `.gitignore`, so the line is kept locally only (v0.5.0 and v0.6.0 commits do not contain it). Either drop
  it from the `git add` list or stop ignoring the file.

### BLK-055 — round calculator fields cannot depend on an expansion
- Date: 2026-12-07
- Domain: Catalogue (game format)
- Status: open
- Symptom: Odin's promo cards (Grumpy Goat, Thor's Hammer) add a 5-point penalty when unplayed, but
  `score.yml` → `rounds.calculator` fields take no `expansion` / `when`, so a promo-only checkbox would show for every
  game. `games/odin-2024` uses a single number input with the penalty in the hint. Generic fix: an optional
  `expansion:` on calculator fields (shared types, API schema, web tracker).

### BLK-056 — Validation API killed by another session's `pkill`
- Date: 2026-12-07
- Domain: Tooling
- Status: resolved ([LRN-048](LEARNINGS.md))
- Symptom: during /add-game (Resident Evil 2), the background `node apps/api/dist/main` on port 3999 exited with code
  144 twice: a concurrent session validating another game ran `pkill -f "node apps/api/dist/main"`, which kills every
  validation API on the machine, and its own server then answered on 3999.

### BLK-057 — Production API out of memory: 503 on every page
- Date: 2026-12-09
- Domain: Library (API) / deployment
- Status: resolved — the cause below was only part of it; the crashes went on in v0.9.1, real cause in [BLK-058](#blk-058--rules-search-indexes-fill-the-production-heap)
- Symptom: `ubc-api` (Cloud Run, 512 MiB, max 1 instance) crashes with `JavaScript heap out of memory` (heap ~251 MB);
  while the only instance restarts, Cloud Run answers 503 (relayed by the web). 13 crashes on `ubc-api-00023-trd`
  (v0.9.0) between 16:09 and 16:47 UTC, already 2 on `00022` (v0.8.0): v0.9.0 has no code change, only more data.
- Cause: `GET /api/games` and `GET /api/bgg/items` (home page) rebuild on every request the whole shared `games`
  table with its tags, mechanics, categories, families, translations and expansions (`DrizzleLibraryStore.hydrate`),
  matching them with `filter` per row (quadratic CPU, 4–20 s answers). A few concurrent requests hold several full
  copies in the heap.

### BLK-058 — Rules search indexes fill the production heap
- Date: 2026-12-10
- Domain: Rules (API)
- Status: resolved in code, not deployed yet ([LRN-050](LEARNINGS.md))
- Symptom: v0.9.1 (BLK-057 fix) still crashes with `heap out of memory`, even with no traffic (first crash 4 min
  after start with only `/api/health` served). Locally, with or without a database, the API holds 258 MB live heap
  at idle, games/ alone 85 MB.
- Cause: `RulesService` built a MiniSearch index for every game × language at start-up (77 × 4); a heap snapshot
  shows 712k `Map`s (MiniSearch's radix tree). Each new game raised the baseline until v0.9.0 crossed the 256 MB limit.

### BLK-059 — Large libraries: ~90 ms CPU and ~5 MB heap per request
- Date: 2026-12-10
- Domain: Library / Picker (API)
- Status: resolved, not deployed yet ([LRN-051](LEARNINGS.md))
- Symptom (audit, Docker with the Cloud Run limits, production game data): with a 467-game library,
  `GET /api/library/:username`, `POST /api/picker` and `GET /api/picker/options/:username` serve 11 req/s at 100% of
  the vCPU (p50 ~900 ms at 10 concurrent requests); at 30 concurrent requests the heap peaks at 258–262 MB, the
  256 MB production limit (live heap after GC stays at 103 MB: no leak).
- Cause: each request reads 836 `games` rows with every column (1.4 MB, descriptions included), ~15k tag, mechanic,
  category, family and translation rows, and fully hydrates the 369 expansions, in 13 queries, while `toLibraryItem`
  uses neither the expansions nor the BGG categories, families and descriptions.

### BLK-060 — An expansion cannot raise the game's player count
- Date: 2026-12-16
- Domain: Games format / Setup (API + web)
- Status: resolved ([LRN-052](LEARNINGS.md))
- Symptom: Food Chain Magnate's Ketchup Mechanism adds a 6th player, but `POST /api/games/food-chain-magnate-2015/setup`
  with 6 players and the expansion returns 400 `playerCount` ("plays with 2 to 5 players"). Same gap for Everdell's
  Bellfaire (5–6) and Heat's 7th player (the ITERATION_LOG entries for those cited BLK-057 by mistake, now corrected).
- Cause: the `players` of an `expansions:` entry in `game.yml` is only metadata of the expansion row; the setup
  service and the game form check the base game's `players` only.
- Workaround: the expansion's extra-player steps are written with `when: { players: { min: 6 } }` and stay hidden.
- Proposed fix (generic, via the orchestrator + ADR): the allowed range = base range widened by the `players` of the
  selected expansions, in the setup service and the web form.
