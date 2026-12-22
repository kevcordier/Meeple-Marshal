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
| `score.yml` | Score categories, multipliers, scales, tiebreakers, `tiebreakRule` (markdown shown on a tie for first place, the players then pick the winner), `rounds` (live round scores on the *Play* page, see below). None for a cooperative game (won or lost together) | no |
| `automa.yml` | Solo automa: a card deck, or a simulated flip deck (see below) | no |
| `play.yml` | Game aids for the *Play* page: rounds, turn steps, available actions | no |
| `rules/*.md` | Rules, one file per chapter, sorted by name | no |
| `theme.css` | CSS variables under `[data-game='<slug>']`; contrast ≥ 7:1 (WCAG AAA) for `--game-accent` on `--game-surface`, on white and under `--game-accent-contrast`, and for `--muted` (#4d4943) on `--game-surface` | no |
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
`negotiation`, `trading`, `trick-taking`, `roll-and-write`, `real-time`, `wargame`, `mythology`, `horror`, `animals`, `racing`, `dexterity`.
An id missing from the vocabulary still works (shown as words: `space-opera` → "Space opera"); to add one for good,
add `tags.<id>` to the four i18n files and the id to `TAGS` in `packages/shared/src/facts.ts` (BGG games get tags
from their BGG categories/mechanics through `apps/api/src/library/bgg-tags.ts`).

The app reads the `game.yml` data (and its translations: names, descriptions, websites, expansion
names) from the database (`games`) only: listings, game page, player count and expansion checks. A new folder is
inserted into it by the API at start-up and on every reload (folder watch in dev); a game already in the database is
never updated by the API: run the seed `pnpm db:seed` after editing `game.yml` or an `i18n/<lang>.yml` file of an
existing game, or after removing a folder. A folder without its database row is not listed nor served; the files only add the companion
content (rules, setup, score, aids, automa, theme) of a listed game. Without `DATABASE_URL` (in-memory storage), the API copies
the whole catalogue at start-up and on every reload.

## Game image

A game folder holds no image: the game page and cards show the BGG thumbnail stored in the database (`games.thumbnail`),
filled by a BGG sync or import (`pnpm --filter api db:import-bgg`) of the game's `bggId`.

## Conditions (`when`)

A setup step (`setup.yml`, `modules/<id>/setup.yml`), a game aid (`play.yml` turn steps and actions) or an automa
card (`automa.yml` → `cards`) can carry a `when:` condition; it applies only when every field given matches:

- `players: { min, max }` — player count range (either bound optional).
- `expansion: <slug>` — that expansion is in play; `expansion: [<slug>, <slug>]` — **any** of these expansions is in
  play (e.g. content shipped in two boxes:
  `when: { expansion: [spirit-island-branch-claw-2017, spirit-island-jagged-earth-2020] }`).
- `withoutExpansion: <slug>` or `withoutExpansion: [<slug>, …]` — **none** of these expansions is in play (base
  content an expansion removes or replaces, e.g. `when: { withoutExpansion: dune-imperium-rise-of-ix-2022 }`).
  Combined with `expansion` like any other field (all must hold).
- `picked: { <step-id>: [<item-id>, …] }` — an earlier setup step drew one of these items (setup only; an automa
  card with `picked` fails to load).
- `pickCount: { <step-id>: { min, max } }` — an earlier drawing step drew that many items, bounds included (a skipped
  step drew 0). Useful with `maxPerPlayer`, e.g. `when: { pickCount: { spirits: { min: 5 } } }` (setup only).

An expansion is identified by its **slug**: the game id of its own row in the `games` table, following the convention
of the game folders (BGG name in kebab-case + publication year, e.g. `lost-ruins-of-arnak-expedition-leaders-2021` for
"Lost Ruins of Arnak: Expedition Leaders", 2021), so that a BGG sync of the expansion lands on the same id. It is
declared in `game.yml` (`expansions: [{ slug, name, bggId }]`), and the game files and `i18n/<lang>.yml`
(`expansions: { <slug>: <name> }`) reference it by that slug. Games declaring the same slug share the expansion row.

An expansion that adds seats declares them with `players: { min, max }` on its `expansions:` entry, e.g.
`{ slug: everdell-bellfaire-2019, name: "Everdell: Bellfaire", bggId: 289057, players: { min: 1, max: 6 } }`. When it
is selected, the allowed player counts of the setup and the game form become the game's `players` widened by it
(lowest `min`, highest `max` of the game and the selected expansions); without it, the game's `players` apply.

Every expansion slug (in `when`, `expansion` and `withoutExpansion` alike, and the `expansion:` of pool items, score categories and automa cards) must be
declared under `expansions:` in `game.yml`, otherwise the game fails to load (reported in the API logs). Pool items,
score categories and automa cards take a single `expansion:` slug.

## Related games (`relations`)

`game.yml` can list the games this one derives from:

```yaml
relations:
  - { type: sequel, slug: first-game-2015 }      # this game is a sequel to first-game-2015
  - { type: reimplementation, bggId: 28720 }     # a re-edition / reworked version of BGG game 28720
  - { type: standalone, slug: big-box-game-2018 } # a stand-alone game or expansion playable without it
```

- `type`: `sequel`, `reimplementation` or `standalone`; the entry always reads "this game is a `<type>` of …".
- `slug` (game id of any `games` row, supported by the app or imported from BGG) or `bggId`; `slug` is tried first.
- The relation is shown on the pages of both games. A related game not in the database yet is skipped (logged) until
  the next `pnpm db:seed`.
- Re-editions are also read from BGG (`boardgameimplementation` links) when a game is synced or imported; a
  `game.yml` relation wins over the BGG one for the same pair of games.

## Re-editions (`reprintOf`, `includedExpansions`)

A re-edition gets its own folder (slug with its own year) holding **only what differs** from the base game:

```yaml
# games/mage-knight-ultimate-edition-2018/game.yml
reprintOf: mage-knight-board-game-2011   # base game folder
name: Mage Knight Ultimate Edition
released: 2018
includedExpansions:                      # expansions shipped in this box
  - mage-knight-board-game-the-lost-legion-expansion-2012
```

- Every file of the base folder is inherited; a file in the re-edition folder wins. `*.yml` files (`game.yml`,
  `setup.yml`, `i18n/<lang>.yml`, …) are **merged key by key** over the base's: nested maps merge, lists replace,
  `key: null` removes the inherited value. Rule chapters (`rules/*.md`, `rules/<lang>/*.md`) and `modules/<id>/` are
  merged by file / folder name, so overriding one chapter is one file. The base's `theme.css` is retargeted to the new slug.
- Dropping inherited content:
  - a rule chapter: add a **blank file of the same name** (empty or whitespace only), in each folder that has it
    (`rules/`, `rules/<lang>/`, `modules/<id>/rules/…`); a blank chapter yields no section;
  - a translation whose id no longer exists in the re-edition (e.g. a removed setup step): set it to `null` in
    `i18n/<lang>.yml`, otherwise the loader warns about an unknown id:

    ```yaml
    # games/<re-edition>/i18n/fr.yml
    setup:
      steps:
        super-power: null
    ```
- Not inherited from the base `game.yml`: `bggId` and `relations`. A `reimplementation` relation to the base is added.
- Override the base-only facts: `name`, `description`, `released`, and in `i18n/<lang>.yml` the translated `name`
  and `description` (otherwise the base's translated name shows).
- One level only: a re-edition of a re-edition fails to load.
- `includedExpansions` (works in any `game.yml`) lists declared expansions that are always in play: their conditions
  are resolved at load time (`expansion:` naming one always holds, `withoutExpansion:` naming one never holds) and
  they are no longer offered as optional expansions. The others (e.g. a later expansion) stay optional.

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

## Several characters per player (`maxPerPlayer`)

`choose: { pool: spirits, perPlayer: 1, maxPerPlayer: 2 }`: each player takes 1 item by default and may take up to 2
(the game form shows +/− buttons in each player's row). `maxPerPlayer` needs `perPlayer` and must not be below it.
The picks stay grouped by player in the setup checklist. Text placeholders such as `{players}` still count players,
not items: word step texts accordingly (e.g. "one board per Spirit").

## Setup filters (`filters`, `tags`)

Pool items can carry free `tags` (kebab-case ids). A setup `filters:` entry lets the players narrow the **random**
draws of one pool, e.g. by complexity:

```yaml
# setup.yml
pools:
  spirits:
    - { id: thunderspeaker, name: Thunderspeaker, tags: [moderate] }
filters:
  - id: spirit-complexity
    pool: spirits
    label: Spirit complexity
    options:
      - { id: low, label: Low }
      - { id: moderate, label: Moderate }
```

- The game form shows one checkbox group per filter whose pool is drawn by an applicable step, all checked by default.
- A random draw only uses items tagged with a checked option; items tagged with none of the filter's options always stay.
  Items picked by the players are not filtered. Too few items left = the usual "pool too small" error.
- `pool` must be a declared pool and option ids must be distinct, or the game fails to load.
- Translations: `setup.filters.<id>.label` and `setup.filters.<id>.options.<option-id>` in `i18n/<lang>.yml`.

See `spirit-island-2017/setup.yml`.

## Setup difficulty (`difficulty`, `levels`)

A pool item can carry a fixed `difficulty: <number>` (negative allowed), or `levels: [d0, d1, …]`, the difficulty of
each level (index = level, 0 = base). When an item with `levels` is drawn or chosen, a level is drawn with it and shown
next to it ("Level 3"). The setup reports the total difficulty of all picks (module steps included).

```yaml
adversaries:
  - { id: england, name: The Kingdom of England, levels: [1, 3, 4, 6, 7, 9, 10] }
scenarios:
  - { id: blitz, name: Blitz, difficulty: 0 }
```

As soon as one item has a difficulty, the game form offers a "Difficulty range" (min / max, empty = no bound): the
random parts (draws and levels) are redrawn, up to 50 times, until the total fits; players' choices are kept. No fit =
an error naming the range.

## Automa (`automa.yml`)

Shown in the *Solo* tab and on the *Play* page. Two kinds:

**Card deck** (default): cards shuffled and drawn one by one (`reshuffle: false` stops at the end of the deck).
`setAside: <n>` (default 0) leaves n random cards out, unseen, at the start and at every reshuffle (Wingspan Pocket:
1 of the 8 Automa cards); at least one card must stay.

```yaml
name: The rival
intro: Draw one card on each rival turn.   # optional
cards:
  - { id: a1, title: Take the lowest card, text: … }
  - { id: x1, title: …, text: …, expansion: my-game-my-expansion-2021 }
```

**Player count** (`players: { min, max }`, either bound optional; absent = any count): the human player counts the
automa is played with, e.g. `players: { max: 1 }` for a solo-only rival (Arnak), `players: { max: 2 }` for Dune:
Imperium's House Hagal. Within that range, the *Play* page's game mode step offers to play with the automa (on by
default) and to pick its options (difficulty, round draw), which start its deck as soon as the game starts; outside
it, the automa is not offered in game. A module automa with `extendsGame` keeps the game's range unless it sets its
own. Helper: `automaPlays` in `@meeple-marshal/shared`.

**Seats** (`seats`, default 1): how many seats the automa takes in the turn order, as one number or per human player
count (`seats: { 1: 2, 2: 1 }`: Dune's 2 Rivals solo, House Hagal at 2 players; a missing count means 1). When the
automa is on, the game mode step adds these seats to the player list, named after famous robots and AIs
(`apps/web/src/lib/robots.ts`), with a robot badge; they play in the turn order and are on the score sheet, but the
setup, the game aids and the automa deck only count the human players. Helper: `automaSeats` in `@meeple-marshal/shared`.

**Card conditions and reshuffle cards**: a card may carry a `when:` (see *Conditions*: `players`, `expansion`,
`withoutExpansion`; not `picked`) to be in the deck only for some player counts or expansion sets, and
`reshuffle: true` to make the whole deck (that card included) be reshuffled before the next draw. Example (Dune:
Imperium's House Hagal deck):

```yaml
cards:
  - { id: arrakeen-solo, title: Arrakeen, text: …, when: { players: { max: 1 } } }
  - { id: arrakeen-duel, title: Arrakeen, text: …, when: { players: { min: 2, max: 2 } } }
  - { id: reshuffle, title: Reshuffle, text: …, when: { players: { min: 2, max: 2 } }, reshuffle: true }
  - { id: carthag, title: Carthag, text: …, when: { withoutExpansion: dune-imperium-immortality-2022 } }
```

Route: `GET /api/games/:slug/automa/deck?players=<n>` deals the deck for `n` players (the *Play* page passes the
session's player count). Without `players` the deck is dealt for **1 player** (the *Solo* tab context): a card with a
`players` bound stays only if that bound admits 1. Each dealt card carries `reshuffle: true` when it is a reshuffle
card.

**Difficulty and tiebreaker** (card deck, e.g. Lost Ruins of Arnak's rival): a card may have harder versions, one per
difficulty variant (`variants: { <variant>: { title?, text } }`, the title defaults to the card's). Before starting,
the player picks how many cards to deal in each variant (`difficulty.variants`, those of expansions not in play are
not offered); the cards are picked at random (the variant with the fewest cards first, a card is never dealt in two
variants) and stay the same for the whole game (reshuffles included). Each dealt card shows the variant's `tag`
badge in its `color`; the total level is the sum of `points` × cards. With `tiebreaker`, each drawn card shows one of
its options, spread evenly over the deck (Arnak's decision arrow: as many left as right arrows).

```yaml
difficulty:
  label: Difficulty
  variants:
    - { id: red, label: Red tiles, tag: Red, color: "#b3261e", points: 1 }
    - { id: purple, label: Purple tiles, tag: Purple, points: 2, expansion: my-game-my-expansion-2021 }
tiebreaker:
  label: Decision arrow
  options: [{ id: left, label: "← Left" }, { id: right, label: "Right →" }]
cards:
  - id: buy
    title: Buy an item
    text: The cheapest one.
    variants: { red: { text: The most expensive one. }, purple: { text: Two cards. } }
```

Route: `GET /api/games/:slug/automa/deck?counts=red:2,purple:1` deals random cards per variant; the response's
`variants` (card id → variant id), passed back as `variants=buy:red,…`, keeps the same cards on the next deal.
Translations: `cards.<id>.variants.<variant>.title/text`, `difficulty.label`, `difficulty.variants.<id>.label/tag`,
`tiebreaker.label`, `tiebreaker.options.<id>`.

**Round draw** (`roundDraw`, card deck, e.g. Arnak's rival objectives): a small pool of cards dealt at the start of
every round (when the deck is reshuffled because it is empty; not on a `reshuffle` card). The player marks each dealt
card as completed first by the automa (it scores `points`, totalled over the game) or by a player, may undo, and may
replace an open card by one left in the pool (the replaced card is out for the round). With `optional: true` the
player opts in before starting; `counts` are the other numbers of cards per round they may pick; `expansion` offers
it only with that expansion in play. Helpers: `roundDrawDeal`, `roundDrawReplace`, `roundDrawResolve` in
`@meeple-marshal/shared`. Translations: `roundDraw.label`, `roundDraw.intro`, `roundDraw.cards.<id>.title/text`.

```yaml
roundDraw:
  label: Rival objectives
  count: 3
  counts: [2, 4]
  points: 2
  optional: true
  expansion: my-game-my-expansion-2021
  cards:
    - { id: buy-item, title: Buy an item, text: Be the first to buy an item this round. }
```

**Module automa extending the game's** (`extendsGame: true` in `modules/<id>/automa.yml`): the game's own automa
(its cards, translated, its difficulty and tiebreaker) plus the cards of this file, under this file's `name` (and
`intro`, else the game's). Such a file has no `difficulty`, `tiebreaker`, `roundDraw` nor `flipDeck`, and its card ids must not
repeat the game's. Arnak: the Spider and Owl Temples add their tile to the rival's stack.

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

**Reaction table** (`reactions`, e.g. Concordia Solitaria's Contrarius): the automa has no deck; after each human
turn, the player picks the card they played (and, for a reaction with `options`, what they did with it), and the app
shows the automa's reaction and rolls the dice it names. Dice are rolled in the browser; the last reaction is kept in
the game session.

```yaml
name: Contrarius
players: { max: 1 }
expansion: concordia-solitaria-2021     # optional, any automa kind: offered only with this expansion in play
prompt: Which card did you play?         # optional: question above the reactions (default: the app's own)
optionPrompt: What did you do with the {card}?   # optional: question above the options, {card} = reaction title
dice:                                    # optional; faces in roll order (numbers or ids), a face may repeat
  - { id: blue, name: Blue die, faces: [1, 2, 3, 4, 5, 1] }
  - { id: red, name: Red die, faces: [land, sea, card], labels: { land: Land colonist, sea: Sea colonist, card: Card 1 } }
reactions:
  - id: prefect
    title: Prefect
    options:                             # at least 2; each { id, label, text?, dice? }
      - { id: produce, label: You produced, text: 1 VP per house in that province. }
      - { id: cash, label: You took the cash, text: Contrarius scores 2 VP. }
  - { id: architect, title: Architect, text: It takes the rolled display card., dice: [blue] }
  - { id: magister, title: Magister, text: …, expansion: some-expansion-2018 }   # `expansion` / `when` as for cards
```

A reaction has either a `text` or `options` (dice then go on the options). A face without a label is shown as written.
The game fails to load on an unknown die id, a label of a face the die does not have, duplicate die / reaction /
option ids, `dice`, `prompt` or `optionPrompt` without `reactions`, or `reactions` combined with `cards`, `flipDeck`, `difficulty`, `tiebreaker`,
`roundDraw`, `setAside` or `extendsGame`. Helper: `rollDice` in `@meeple-marshal/shared`.

An automa needs `cards`, a `flipDeck` or `reactions` (the game fails to load otherwise). Translations go under
`automa:` in `i18n/<lang>.yml` (`name`, `intro`, `prompt`, `optionPrompt`, `cards.<id>.title/text`, `flipDeck.colors.<id>`, `flipDeck.counters`,
`flipDeck.addCard`, `flipDeck.addCounter`, `flipDeck.emptyDeck`, `dice.<id>.name`, `dice.<id>.labels.<face>`,
`reactions.<id>.title/text`, `reactions.<id>.options.<option>.label/text`). The simulation lives in `@meeple-marshal/shared`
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
  - { id: dig, title: Dig at a site, tag: Main, text: …, when: { expansion: my-game-my-expansion-2021 } }
```

`text` is markdown; `when` takes `players`, `expansion` (one id or a list, any of) and `withoutExpansion` (none of)
like `setup.yml`. Translations go under `play:` in
`i18n/<lang>.yml` (`turn.<id>.title/text`, `actions.<id>.title/text/tag`).

## Live round scores (`score.yml` → `rounds`)

For games played over several rounds until someone reaches a score (Flip 7, Skull King-like games…). The *Play*
page then shows a score tracker **instead of the `play.yml` aids**: one column per player, one row per round, a
calculator to score each player's round, running totals, ranking and the points still needed. The game ends at the
**end of the round** in which a total reaches `target` (a "last round" banner shows as soon as the round being
entered gets someone there). With `targets`, the new-game form offers a "Target score" choice among `target` and
`targets` (lowest first, `target` preselected); the value picked is kept in the game session and used by the tracker
(same idea as the automa `roundDraw.count` / `counts`). Ties for first place show `tiebreakRule`. Editing the last round is always possible, and
"Record the play" opens the score sheet with each total in `category`.

```yaml
rounds:
  target: 200          # optional: the game ends at the end of the round in which a total reaches it
  targets: [100, 300]  # optional: other targets the players may pick instead in the new-game form (needs `target`)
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
id, an unknown `category`, or `targets` without a `target` / repeating a value or `target` makes the game fail to load. The computation lives in `@meeple-marshal/shared` (`roundScore`), used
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
