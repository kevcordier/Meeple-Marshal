# Games

One folder per game. The folder name is the *slug* used in URLs and as the game id everywhere (plays, library).

**Slug = English name in kebab-case + first release year**: `lost-ruins-of-arnak-2020`, `7-wonders-2010`. Use the
official English name (as on BoardGameGeek), drop articles' punctuation and accents (`café` → `cafe`), and take the
year of the first edition. The API refuses to load a game whose folder name breaks this rule or whose year differs
from `released` in `game.yml` (which is therefore required).

| File | Purpose | Required |
| --- | --- | --- |
| `game.yml` | Metadata: name, BGG id, players, duration, expansions, Melodice link | yes |
| `setup.yml` | Setup steps, drawable pools (characters, modules…) | no |
| `score.yml` | Score categories, multipliers, scales, tiebreakers, `tiebreakRule` (markdown shown on a tie for first place, the players then pick the winner), `rounds` (live round scores on the *Play* page, see below) | no |
| `automa.yml` | Solo automa: a card deck, or a simulated flip deck (see below) | no |
| `play.yml` | Game aids for the *Play* page: rounds, turn steps, available actions | no |
| `rules/*.md` | Rules, one file per chapter, sorted by name | no |
| `theme.css` | CSS variables under `[data-game='<slug>']` | no |
| `cover.webp` / `cover.jpg` / `cover.png` | Cover / box-art image, shown on the game page and game cards (see below) | no |
| `i18n/<lang>.yml` | Text translations (`fr`, `de`, `es`, `en`) | no |
| `rules/<lang>/*.md` | Translated rules | no |
| `modules/<id>/` | A pool item with its own setup steps and rules (see below) | no |

## Game facts (`game.yml`)

Optional fields shown in an "about the game" block on the game page (empty ones are hidden):

| Field | Format |
| --- | --- |
| `released` | **Required.** First release: `2020`, `"2020-10"` or `"2020-10-01"`; its year must be the slug's year (an invalid date or a mismatch makes the game fail to load) |
| `designers`, `developers`, `artists`, `publishers` | Lists of names, as credited on BoardGameGeek. Names are never translated. |
| `tags` | Genre / mechanics / theme ids, English kebab-case, from the vocabulary below |
| `complexity` | `light`, `medium` or `hard`, shown translated. Rule of thumb from the BGG weight: below 2 → `light`, 2 to 3.5 → `medium`, above 3.5 → `hard`. Any other value makes the game fail to load. |
| `bggId` | BoardGameGeek id: links the game with the synced library and adds a link to its BGG page (`https://boardgamegeek.com/boardgame/<bggId>`). |
| `website` | Official website of the game (absolute `http(s)` URL, e.g. the publisher's product page), opened in a new tab. An invalid URL makes the game fail to load. A translation may override it with a localized page (`website:` in `i18n/<lang>.yml`). |

**Tag vocabulary.** Tags are translated once for the whole app, in the web i18n files
(`apps/web/src/lib/i18n/en.ts`, `fr.ts`, `de.ts`, `es.ts`, keys `tags.<id>`), never per game. Available ids:
`worker-placement`, `deck-building`, `engine-building`, `area-control`, `set-collection`, `tile-placement`,
`cooperative`, `solo`, `drafting`, `dice`, `exploration`, `adventure`, `economic`, `card-game`, `family`, `party`,
`strategy`, `abstract`, `fantasy`, `sci-fi`, `historical`, `puzzle`, `push-your-luck`, `hand-management`,
`resource-management`, `route-building`, `legacy`, `campaign`, `deduction`, `bluffing`, `hidden-roles`,
`negotiation`, `trading`, `trick-taking`, `roll-and-write`, `real-time`, `wargame`, `mythology`, `horror`, `animals`, `racing`.
An id missing from the vocabulary still works (shown as words: `space-opera` → "Space opera"); to add one for good,
add `tags.<id>` to the four i18n files.

## Cover image

An optional illustration of the game, served at `/api/games/<slug>/cover`:

- **Exactly one** file named `cover.webp`, `cover.jpg` or `cover.png` (the extension sets the image type).
  Several cover files, or a file over **1 MB**, make the game fail to load (reported in the API logs).
- Recommended: **webp, about 600 px wide**, well under the limit (a few hundred KB at most).
- Box art is copyrighted: prefer the publisher's press-kit images, and **credit the rights holder** with
  `coverCredit:` in `game.yml` (e.g. `coverCredit: Box art © Czech Games Edition`), shown under the cover.
  Without a rights-cleared image, leave the game without a cover.

## Conditions (`when`)

A setup step (`setup.yml`, `modules/<id>/setup.yml`) or a game aid (`play.yml` turn steps and actions) can carry a
`when:` condition; it applies only when every field given matches:

- `players: { min, max }` — player count range (either bound optional).
- `expansion: <id>` — that expansion is in play; `expansion: [<id>, <id>]` — **any** of these expansions is in play
  (e.g. content shipped in two boxes: `when: { expansion: [branch-and-claw, jagged-earth] }`).
- `picked: { <step-id>: [<item-id>, …] }` — an earlier setup step drew one of these items (setup only).

Every expansion id (in `when`, and the `expansion:` of pool items, score categories and automa cards) must be
declared under `expansions:` in `game.yml`, otherwise the game fails to load (reported in the API logs). Pool items,
score categories and automa cards take a single `expansion:` id.

## Modules

A pool item (board side, temple, scenario…) becomes a **module** when it has a folder `modules/<id>/`, named after
the item's id. When the item is drawn (or chosen), its module plugs into the game:

| File | Purpose |
| --- | --- |
| `modules/<id>/setup.yml` | `steps:` grafted into the setup (same fields as `setup.yml` steps, plus `after`) |
| `modules/<id>/rules/*.md` | Rules of the module, added to the game's rules |
| `modules/<id>/rules/<lang>/*.md` | Translated rules of the module |
| `modules/<id>/i18n/<lang>.yml` | `steps:` texts of the module, by id |

- A module step goes right after the step that drew the module, or after the game step named by `after:`
  (e.g. `after: sites`). `when:` works as usual, e.g. `when: { players: { max: 1 } }` for a solo-only step.
- In the rules tab, the link from the setup only shows the game's rules plus those of the modules in play
  (`?modules=a,b`); the search is limited the same way.
- A step can also depend on an earlier draw: `when: { picked: { board: [bird, snake] } }`.
- **Optional module (yes/no)**: a step drawing 1 item from a pool of exactly 2 items, only one of which has a
  `modules/<id>/` folder (e.g. `no-choam` / `choam`), is shown as a **checkbox** in the game form (unchecked = the
  other item). With `when: { expansion: <id> }`, it is listed in the choices block under that expansion (with a list, under
  the first selected one, in the `game.yml` order). A "Random modules" button
  turns each module on or off at random.
- **Expansion content as modules**: an owned expansion is in play, but its content can be split into optional
  modules: its pool items (Leaders…) stay available, while its core content is a yes/no module like any other (e.g.
  Uprising's `tech-tiles-choice` for Rise of Ix, `modules/tech-tiles/`). Steps that need that content use
  `when: { picked: { tech-tiles-choice: [tech-tiles] } }` rather than `expansion:`; a module step with a `picked`
  condition must come after the step it refers to (use `after:`).

See `lost-ruins-of-arnak-2020/modules/` (one module per temple).

## Automa (`automa.yml`)

Shown in the *Solo* tab and on the *Play* page. Two kinds:

**Card deck** (default): cards shuffled and drawn one by one (`reshuffle: false` stops at the end of the deck).

```yaml
name: The rival
intro: Draw one card on each rival turn.   # optional
cards:
  - { id: a1, title: Take the lowest card, text: … }
  - { id: x1, title: …, text: …, expansion: my-expansion }
```

**Flip deck** (`flipDeck`): the app simulates an automated player's deck of colored cards, as Mage Knight's Dummy
player. Each turn it flips `flip` cards to its discard pile; with `extraPerCounter`, it then flips one more card per
counter it holds of the **last** flipped card's color. If its deck is empty at the start of its turn, it shows
`emptyDeck` (it announces the end of the round) until the player starts a new round. At each new round, the whole
discard pile goes back into the deck and the player may add one card (`addCard`) and one counter (`addCounter`) of a
chosen color (omit either label to disable it). Before starting, the player sets the starting counters (`start` is
the expected number) and may adjust the deck composition.

```yaml
name: Dummy player
intro: …
flipDeck:
  colors: [{ id: red, label: Red }, { id: blue, label: Blue }]   # ids key the deck and the counters
  deck: { red: 8, blue: 8 }          # starting cards per color (declared colors only)
  flip: 3
  extraPerCounter: true
  counters: { label: Crystals, start: 3 }
  addCard: Card added to its deck     # new-round label (optional)
  addCounter: Crystal gained          # new-round label (optional)
  emptyDeck: "It announces the end of the round."
```

Options for other automated players (Mage Knight's Volkare): `counters` is optional (no counters, no extra flips);
each color may have a `text`, shown with the flipped cards to say what the automa does; `reshuffle: false` keeps the
discard pile aside at a new round (the deck is never reshuffled); `onEmpty: repeat` keeps the automa playing once its
deck is empty, each turn showing `emptyDeck` (default `end-round`: it announces the end of the round and waits).

**Automa brought by a module**: a scenario module may have its own `modules/<id>/automa.yml` (same format), translated
under `automa:` in `modules/<id>/i18n/<lang>.yml`. When that module is drawn at setup, the *Play* page uses its automa
instead of the game's own; the *Solo* tab lets the player pick among all of them (`GameDetail.automas`, route
`GET /api/games/:slug/automa/deck?module=<id>`).

`cards` and `flipDeck` can't both be missing (the game fails to load). Translations go under `automa:` in
`i18n/<lang>.yml` (`name`, `intro`, `cards.<id>.title/text`, `flipDeck.colors.<id>`, `flipDeck.counters`,
`flipDeck.addCard`, `flipDeck.addCounter`, `flipDeck.emptyDeck`). The simulation lives in `@ubc/shared`
(`flipDeckStart`, `flipDeckTurn`, `flipDeckNewRound`), tested from the API.

## Game aids (`play.yml`)

Shown on the *Play* page while a game is in progress, next to the timer, the turn order, the rule search and the automa.
A game whose `score.yml` has a `rounds` block shows the live round scores instead (see below); its `play.yml`, if
any, still sets `rounds` / `rotateFirstPlayer` for the turn order.

```yaml
rounds: 5                 # optional: number of rounds
rotateFirstPlayer: true   # the first player passes to the next player each round
turn:                     # how a turn / round goes, in order
  - { id: draw, title: Start of the round, text: Fill your hand up to 5 cards. }
  - { id: rival, title: The rival, text: …, when: { players: { max: 1 } } }
actions:                  # available actions; `tag` is an optional label
  - { id: dig, title: Dig at a site, tag: Main, text: …, when: { expansion: my-expansion } }
```

`text` is markdown; `when` takes `players` and `expansion` (one id or a list, any of) like `setup.yml`. Translations go under `play:` in
`i18n/<lang>.yml` (`turn.<id>.title/text`, `actions.<id>.title/text/tag`).

## Live round scores (`score.yml` → `rounds`)

For games played over several rounds until someone reaches a score (Flip 7, Skull King-like games…). The *Play*
page then shows a score tracker **instead of the `play.yml` aids**: one column per player, one row per round, a
calculator to score each player's round, running totals, ranking and the points still needed. The game ends at the
**end of the round** in which a total reaches `target` (a "last round" banner shows as soon as the round being
entered gets someone there); ties for first place show `tiebreakRule`. Editing the last round is always possible, and
"Record the play" opens the score sheet with each total in `category`.

```yaml
rounds:
  target: 200          # optional: the game ends at the end of the round in which a total reaches it
  category: points     # optional: score category that receives the final total (default: the first one;
                       # it must take the value as is, no multiplier nor table)
  calculator:          # optional: without it, one plain number input per player and round
    - { id: numbers, label: Number cards, type: pick, values: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12], unique: true }
    - { id: double, label: x2, type: multiplier, factor: 2, appliesTo: [numbers] }
    - { id: modifiers, label: Modifiers, type: pick, values: [2, 4, 6, 8, 10], unique: true }
    - { id: flip-7, label: Flip 7, type: bonus, points: 15, autoWhen: { field: numbers, count: 7 } }
    - { id: bust, label: Bust, type: zero }
```

| `type` | Shown as | Points |
| --- | --- | --- |
| `pick` | Chips to tap (`values`, distinct numbers). `unique: true`: each value at most once (tap again to remove); otherwise a value can be tapped several times | Sum of the values picked |
| `number` | A number input (may be negative) | The number |
| `multiplier` | Checkbox | Multiplies the points of the `appliesTo` fields (`pick` / `number` ids) by `factor`; several multipliers on a field multiply together |
| `bonus` | Checkbox | Adds `points`. With `autoWhen: { field, count }` it is ticked automatically once `count` values are picked in that `pick` field |
| `zero` | Checkbox | The round scores 0, whatever else was entered (a bust) |

Round score = `zero` ticked → 0; otherwise the sum of every `pick` / `number` field after its multipliers, plus the
bonuses ticked. A multiplier never touches other fields nor bonuses (Flip 7: (numbers × 2) + modifiers + 15). Every
field also takes an optional `hint`. Labels and hints are translated in `i18n/<lang>.yml` under
`score.rounds.calculator.<id>.label/hint`. An unknown or wrong `appliesTo` / `autoWhen.field` id, a duplicate field
id or an unknown `category` makes the game fail to load. The computation lives in `@ubc/shared` (`roundScore`), used
by the web tracker and tested from the API. With `lowestWins: true`, the lowest total ranks first.

## Conventions

- Base files are written in **English** (`lang: en` in `game.yml`, the default).
- Ids (expansions, pools, items, steps, score categories) and file names are **English kebab-case**.

## Translations

The app is available in English, French, German and Spanish. For another language than the one in `game.yml`:

- `i18n/<lang>.yml` holds only the **texts**, keyed by id (see `_template/i18n/fr.yml` and
  `lost-ruins-of-arnak-2020/i18n/fr.yml`). Ids, conditions, scales, multipliers, etc. stay those of the original files;
  any missing text keeps its original version. An unknown id is reported in the API logs.
- `rules/<lang>/*.md` replaces the whole rulebook for that language (any file names).

If a language is not translated, the app shows the original version with a notice.

Create a game: `pnpm new-game <english-name>-<year> "<Game name>"` from the repository root (it pre-fills `released`).

The API reloads the files on every start (and live in dev, see `GAMES_WATCH`).
