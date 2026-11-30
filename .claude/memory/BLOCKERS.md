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
