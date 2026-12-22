---
name: add-game
description: Add a new board game to the companion (games/<slug>/ folder with game.yml, setup, score, play aids, automa, rules, theme, English content and the translations the user picks among fr/de/es), then validate it loads in the API. Base game first; each expansion is added afterwards by its own run in expansion mode. Use when the user asks to add, create or onboard a game or an expansion into the game list.
argument-hint: "<Game name> [bgg id or url] [rulebook path]"
---

# Add a game

Goal: a new `games/<slug>/` folder that the API loads without errors, with content in English and translations
in the languages chosen at intake (among fr / de / es). Game content is **data only**: no code change is expected. The format reference is
[games/README.md](../../../games/README.md); the most complete example is
[games/lost-ruins-of-arnak-2020/](../../../games/lost-ruins-of-arnak-2020/).

Arguments: `$ARGUMENTS`

## Two modes: base game first, then each expansion

- **Base game mode** (default): adds the base game **alone**, never its expansions. Expansions are offered only
  once the base game is done and validated (step 7).
- **Expansion mode**: `$ARGUMENTS` names an expansion (or the run comes from the step 7 hand-off) whose base game
  already has a folder in `games/` (find it with `grep -rln "bggId: <base id>" games/*/game.yml` or by name). The
  same steps apply, adapted to the existing folder:
  - no expansions question (the run is about this one expansion), no scaffold (skip step 2);
  - step 0: ask only about translations of the expansion (default: the languages the base game already has,
    `ls games/<base>/i18n/`), its localized rulebooks, an automa mechanic if needed, and missing inputs;
  - step 1: the rules agent reads only the expansion rulebook (and its FAQ entries), plus the base files it
    changes;
  - step 3: declare the expansion under `expansions:` in the base `game.yml` (`slug`, `name`, `bggId`, `players`
    if it adds seats), and add its content to the existing files with `expansion:` / `when: { expansion: … }` /
    `withoutExpansion:` (an expansion automa goes in `automa.yml` with the same conditions); add its rules as new
    chapters (`rules/NN-<expansion-topic>.md`), never rewrite base content beyond what the expansion changes;
  - step 4: translation agents add only the new keys (`expansions`, new ids, new rules chapters) to the existing
    files of each language;
  - step 5: also check that the expansion content shows only with the expansion selected.
  If the base game has no folder yet, stop and offer to add the base game first.

## Token budget

Everything read into this context is re-read on every later turn, so keep it lean:

- **Read only what you need.** Start from `games/_template/` (every file and key) and the README sections the game
  uses: list them with `grep -n '^## ' games/README.md`, then read one with `sed -n '<start>,<end>p'`. Open an
  Arnak file only to check a syntax you are unsure of (e.g. `automa.yml`, `modules/`), never the whole folder.
- **Delegate bulk reading and writing to subagents** (rules extraction in step 1, translations in step 4): their
  input and output stay out of this context; only their short report comes back.
- **Filter command output**: `| tail -20` on builds, `grep` for failures, `jq` to count or pick JSON fields
  instead of printing whole responses.
- **Do not re-read a file you just wrote.**
- **One game per session.** When asked for several games, finish one, then suggest `/compact` or a new session
  before the next.

## 0. Intake: ask everything up front

Before scaffolding or writing any file, settle the scope with the developer **in one round of questions**, so the
rest of the work runs without interruptions.

1. Parse `$ARGUMENTS` (name, BGG id/url, rulebook path) and do a quick lookup only (`ls games/`, a RulesPal or
   BGG check) to identify the base game, its release year and its expansions (kept for the step 7 hand-off, not
   asked here). Do not start reading the rulebook yet.
2. List what is still missing or uncertain among the inputs of step 1 below (name, BGG id, rules source…).
3. Decide the **automa** yourself — never ask whether to add one. Check whether the game (in expansion mode: the
   expansion) ships an official solo automa, then; an automa that only an expansion brings waits for that
   expansion's run:
   - **None**: add no `automa.yml`; never invent one (content must come from a real rulebook).
   - **Compatible** (the automa fits the `automa.yml` format of [games/README.md](../../../games/README.md):
     a card deck or a simulated flip deck, see its *Automa* section): add it.
   - **Not compatible** (it needs a mechanic the format cannot express, e.g. dice, a priority board, a decision
     flowchart): ask in the intake below whether to add that mechanic, i.e. extend the format **generically**
     (API + web + `games/README.md`, through the `orchestrator` agent) before writing the automa. Name the missing
     mechanic in the question. If the answer is no, add no `automa.yml`.
4. Ask the developer with a **single** `AskUserQuestion` call (up to 4 questions, each self-contained):
   - **Translations**: which languages besides English (always written)? `multiSelect: true` with *Français*,
     *Deutsch*, *Español*; recommend all three.
   - **Localized rulebooks**: for each chosen language, can the developer provide the official rulebook of the
     game (in expansion mode: of the expansion) in that language (files or URLs, via *Other*)? Options:
     *I'll provide them* / *Find them yourself* (publisher site, RulesPal header links, BGG files) /
     *Translate from English*. Merge this with the rules-source question of step 2 when both are needed.
   - **Automa mechanic**: only in the *not compatible* case of step 3.
   - Then use the remaining slots for the missing inputs of step 2 (e.g. which rules source, the BGG id when
     several entries match, a rulebook file). Never ask for something you can find or infer yourself.
   If there is nothing to ask, skip the call.
5. Restate the agreed scope in one short message (slug, mode, automa added / not / why, rules source,
   translation languages and the localized rulebook found or missing per language) and go
   on. Do not ask again later about something settled here, unless new facts contradict it — then ask once,
   explaining why. The only planned stop after this is the setup options checkpoint of step 3.

## 1. Gather the inputs

Collect, asking the user only for what you cannot find or infer (the intake of step 0 already covered the
questions):

- **Name** (official English name), **first release year** (from BGG) and **slug** = English name in kebab-case +
  `-<year>` (e.g. `lost-ruins-of-arnak-2020`). The API rejects any other folder name, and the year must match
  `released` in `game.yml`. RulesPal URLs below use their own slug, without the year.
- **BGG id** of the base game (in expansion mode: of the expansion). Verify ids on boardgamegeek.com, never guess.
- **Source of the rules**: by default [RulesPal](https://rulespal.com) (see below); a rulebook file/URL the user
  provides takes precedence.
- **Localized rulebooks**: for each chosen language, the official rulebook of the game (or of the expansion) in
  that language, when one exists (developer-provided, else the publisher's localized PDF). Record which ones were
  found per language; a missing one means that part is translated from English.
- **Scope**: the mode and the automa decided in step 0; which files are wanted (default: everything the game
  justifies). In base game mode no expansion is declared in `game.yml` and none of its content is written.
- **Expansion vs module**: an *expansion* is a separate product (own BGG entry) declared in `game.yml`. An optional
  module shipped in the base box (e.g. Uprising's CHOAM) is **not** an expansion: model it as a setup choice (a pool
  item + `modules/<id>/`). An expansion may itself bring several modules (pool items with `expansion: <id>`).
  When modules can be **combined** in one game (Dune: Imperium), give each module its own yes/no pool and step
  (`no-<id>` / `<id>`); a single pool with `count: 1` only fits mutually exclusive modules (Arnak temples).
  Put module choice steps **before** the game steps their `after:` targets: a module step aimed at a step that
  already came is placed right after the choice instead.

### Rules source: RulesPal

RulesPal pages are server-rendered and readable with a web fetch. URLs use a lowercase hyphenated slug (usually
the same as ours, but check it):

| URL | Content |
| --- | --- |
| `https://rulespal.com/<slug>/rulebook` | Near-full text of the official rulebook (components, setup, turn, actions, end of game & scoring, solo). Its header links the publisher page and a PDF, and the expansion rulebooks. |
| `https://rulespal.com/<slug-of-expansion>/rulebook` | Expansion rulebooks (e.g. `ark-nova-marine-worlds`), linked from the base game rulebook header. |
| `https://rulespal.com/<slug>/faq` | Hundreds of player questions grouped by topic, expansions included; one page per answer at `/<slug>/faq/<question-slug>`. |
| `https://rulespal.com/<slug>` | AI rules chat (not a source — ignore). |

How to use it:

- **Do not read the rulebook in this context.** Spawn one `general-purpose` agent (`model: "sonnet"`) with the
  rules URLs (base game, or the expansion in expansion mode) and the scope of step 0. It writes a compact notes file to the session
  scratchpad (`<scratchpad>/<slug>-notes.md`) and replies only with its path and any doubts. In the notes:
  components, setup steps, turn structure, actions, end-game trigger, scoring (every value and tiebreak), solo/automa
  rules, expansion changes, useful FAQ clarifications. Facts and numbers only, in its own words, no copied text,
  each section tagged with its source URL. Work from that file; fetch a page yourself only for a single
  doubtful fact.
- Rulebook pages are long (60k+ characters) and a single fetch gets truncated, with the rest summarized by a
  model, which can be wrong. The agent must read the rulebook **section by section** (one chapter per fetch,
  verbatim facts only) or work from the linked PDF, and never rely on the summarized part for numbers or rules.
- Use the FAQ to settle ambiguities and to write `hint` texts and clarifications in the rules (e.g. a
  "Common questions" section), rephrased.
- The text on RulesPal is the publisher's copyrighted rulebook: it is a **source to read, never to copy**.
  Rephrase and summarize everything (see the content rules below). Note the rulebook edition/year it reflects.
- A rulebook PDF (user link or RulesPal's linked PDF) can be turned into text without extra tools on macOS with a
  PDFKit script: `import PDFKit` / `PDFDocument(url:)` / `page(at:).string`, run with `swift <script> <pdf>`
  (the Read tool needs `pdftoppm`, often missing). BGG file links are pre-signed and expire within ~2 minutes:
  download them immediately.
- If the game is not on RulesPal (`/<slug>/rulebook` returns 404 and the homepage grid does not list it), fall
  back to the publisher's official rulebook and tell the user.
- Cross-check key numbers (player counts, rounds, scoring values) with BoardGameGeek or the publisher PDF when
  RulesPal shows `TODO` markers or the text looks incomplete.

Then check the game does not already exist: `ls games/` (also search for the BGG id: `grep -rn "bggId: <id>" games/`).
If it exists, stop and ask whether to complete the existing folder instead.

## 2. Scaffold

```sh
pnpm new-game <slug> "<Game name>"
```

This copies `games/_template/` (folders starting with `_` are ignored by the API). Delete the template files the
game does not need rather than leaving placeholder content (e.g. no `automa.yml` without a solo automa).

## 3. Fill the English base files

Write everything in **English**, with **English kebab-case ids**. Keep `lang: en` in `game.yml`.

**Setup options checkpoint.** Write `game.yml` and `setup.yml` first, then stop and have the developer validate
the setup options before writing any other file. Show a short list (from the file you just wrote, not re-read):
each choice the setup offers (pools: what is chosen or drawn, by whom, `count` / `perPlayer`; module yes/no
choices; variants), and the steps that depend on the player count or on a `picked` option; in expansion mode,
only what the expansion adds or changes. Then ask with one `AskUserQuestion`: *Validate* / *Change something*
(details via *Other*). Apply the changes and ask again until validated; only then go on with the other files.

| File | What to put in it |
| --- | --- |
| `game.yml` | `name`, `bggId`, `players`, `duration`, `age`, `solo`, `complexity` (`light` / `medium` / `hard` from the BGG weight, rule of thumb in `games/README.md`), `melodiceUrl` (only if the playlist URL is verified, else `null`), a 2–4 line `description` ending with designers, publisher and year, `expansions` (`slug`, `name`, `bggId`; the slug is the expansion's BGG name in kebab-case + year, e.g. `ark-nova-marine-worlds-2023`). Game facts from the BGG credits: `released` (year, or `YYYY-MM[-DD]` if known), `designers`, `developers`, `artists`, `publishers` (original publisher first); leave out anything you cannot verify. BGG pages return 403 to automated fetches and its XML API needs `BGG_API_TOKEN`: if neither works, ask the user to paste the content of `https://boardgamegeek.com/boardgame/<bggId>/<name>/credits` (it also lists categories and mechanisms, useful for tags). Only the original publisher goes in `publishers`, not localized editions. `tags`: 4–9 ids from the vocabulary in `games/README.md`; propose a new vocabulary entry (with en/fr/de/es labels in the web i18n files) only if really needed. |
| `setup.yml` | Ordered `steps` (`id`, `title`, `text`), `pools` for anything drawn or chosen (`choose: { pool, count \| perPlayer }`, plus `maxPerPlayer` when a player may play several characters), `when:` for player-count / expansion / `picked` conditions. |
| `score.yml` | **None for a cooperative game** (the team wins or loses together, even with an official score or campaign XP): delete the template file. Otherwise one category per column of the official score pad, with `multiplier`, `table`, `hint`, `expansion` as needed; `tiebreakers` (category ids); `tiebreakRule` (rephrased official tiebreak rule, markdown, shown on a tie); `lowestWins`. |
| `play.yml` | `rounds` if fixed, `rotateFirstPlayer`, `turn` steps in order, `actions` with an optional `tag`. |
| `automa.yml` | Only per the automa decision of step 0 (official automa, compatible or format extended): `name`, `intro`, `reshuffle`, `cards` (`id`, `title`, `text`; optional `when` for player-count or expansion-dependent cards, incl. `withoutExpansion` for base cards an expansion removes, and `reshuffle: true` for a reshuffle card). |
| `rules/NN-<chapter>.md` | One file per chapter, numbered to sort (`01-overview.md`, `02-round.md`…). Headings `#`/`##` so the rule search can index sections. |
| `theme.css` | `[data-game='<slug>']` with `--game-accent`, `--game-accent-contrast`, `--game-surface`, `--game-font-title`, inspired by the box art. Contrast ≥ 7:1 (WCAG AAA) for the accent on the surface, on white and under the accent contrast colour, and for `--muted` (#4d4943) on the surface. |
| `cover.webp` (or `.jpg` / `.png`) | Optional, only with a rights-cleared image (publisher press kit preferred): one file, ≤ 1 MB, ~600 px wide webp recommended. Credit it with `coverCredit:` in `game.yml`. Never invent or scrape an image without clear rights. |
| `modules/<id>/` | Only when a pool item (board side, scenario…) brings its own setup steps or rules. See the README. |

Content rules (non-negotiable):

- **Never copy rulebook text.** Rephrase and summarize in your own words; keep numbers and rule facts exact.
- Each expansion-only element carries `expansion: <slug>` (pool items, score categories) or
  `when: { expansion: <slug> }` (steps, turn steps, actions). Every expansion slug used must be declared in `game.yml`.
- Solo-only content uses `when: { players: { max: 1 } }`.
- `text` fields are markdown; use `>` folded blocks for long text and quote strings containing `:` or `#`.

**If the format cannot express something** (a rule, a setup dependency, a scoring mechanism): do not hard-code a
special case and do not bend the data into something misleading. Stop, explain the gap to the user, and propose
a **generic** format extension — that is a code change spanning API, shared types and web, so it goes through
the `orchestrator` agent and gets an ADR entry.

## 4. Translations (languages chosen at intake)

Only the languages chosen in step 0; skip this step if none were chosen. Do not write translations in this
context: once the English files are final, spawn **one agent per chosen language in parallel** (one message,
`subagent_type: "general-purpose"`, `model: "sonnet"`). Brief each with: the game folder path, its language, the
rules below, `games/_template/i18n/fr.yml` as the key reference, the official localized names you know (game,
expansions), the **localized rulebooks** found for that language (path or URL; say which
are missing), and the instruction to reply only with the list of files written (no file content). Then check their work without reading it: the API validation of step 5 flags unknown ids,
and `ls games/<slug>/rules/<lang>/` must match `ls games/<slug>/rules/*.md`.

Rules for each chosen language:

- When a localized rulebook exists for the base game or an expansion, use it as the reference for official
  names and terminology of that part (components, actions, icons, scoring terms) and to check the facts; still
  rephrase, never copy its text. Parts without one are translated from the English files.

- `i18n/<lang>.yml`: texts only, keyed by the ids of the English files (see `_template/i18n/fr.yml` for every
  available key: `name`, `description`, `expansions`, `setup.pools`, `setup.steps`, `score.categories`, `score.tiebreakRule`, `play`,
  `automa`). Use the **official published name** of the game and its expansions in that language when one exists
  (e.g. *Lost Ruins of Arnak* → *Les Ruines Perdues de Narak*), and the official in-game terminology.
- `rules/<lang>/*.md`: the full translated rulebook (it replaces the English rules for that language), same
  heading structure.
- Modules: `modules/<id>/i18n/<lang>.yml` and `modules/<id>/rules/<lang>/*.md`.

Never add ids, conditions or numbers in translation files — only texts.

## 5. Validate the game loads

A malformed game is **silently skipped** by the API (only logged), so check explicitly:

```sh
pnpm --filter @meeple-marshal/shared build 2>&1 | tail -5 && pnpm --filter api build 2>&1 | tail -5
P=$(( 4000 + RANDOM % 1000 ))   # a port of your own: other sessions may be validating games at the same time
lsof -ti tcp:$P -sTCP:LISTEN && echo "port $P taken, pick another"   # must print nothing
PORT=$P DATABASE_URL= GAMES_WATCH=false node apps/api/dist/main > /tmp/meeple-marshal-api.log 2>&1 &
# wait until it listens, then:
curl -sf localhost:$P/api/games | grep -o '"slug":"<slug>"'
for l in en <chosen langs>; do curl -sf "localhost:$P/api/games/<slug>?lang=$l" > /dev/null && echo "$l ok"; done
curl -sf "localhost:$P/api/games/<slug>/rules/search?q=<a rule keyword>&lang=en" | head -c 500
curl -sfI localhost:$P/api/games/<slug>/cover   # only if the game has a cover: 200 + image Content-Type
grep -E "WARN|ERROR" /tmp/meeple-marshal-api.log | grep "<slug>"   # must print nothing: load errors, unknown translation ids
kill $(lsof -ti tcp:$P -sTCP:LISTEN)   # stop only your own server, never `pkill -f`: it kills other sessions' servers
```

Use the session scratchpad instead of `/tmp` when one is available. Shell variables may not survive between tool
calls: write the chosen port down and reuse the number. If the server log shows `EADDRINUSE` or the process exits
early, `curl` is reading someone else's API: pick another port. Fix every error or warning, then re-run.
Also check in the JSON that setup steps, pools, score categories and play aids appear as expected (with `jq`
on the fields you need, e.g. `jq '[.setup.steps[].id]'`, not the whole response), and that
expansion-only content only shows with the expansion (`POST /api/games/<slug>/setup`).

Optionally, run `pnpm dev` and look at the game pages (library, setup, rules, score, play) in each language.

## 6. Golden rule checks

```sh
pnpm build 2>&1 | tail -15 && pnpm test 2>&1 | tail -25 && pnpm check 2>&1 | tail -10
```

If a command fails, re-run only that one without the filter to read the full error.

Add `pnpm --filter api test:e2e` if any API code was touched (it should not have been). Report each result; if one
fails or cannot run, say so with the output — never "it should work".

## 7. Registers and hand-off

- [.claude/memory/EVALS.md](../../memory/EVALS.md): the validation and check results.
- [.claude/memory/BLOCKERS.md](../../memory/BLOCKERS.md) / [LEARNINGS.md](../../memory/LEARNINGS.md): any format
  gap or bug hit along the way.
- [.claude/memory/ITERATION_LOG.md](../../memory/ITERATION_LOG.md): one short entry.
- Summarize for the user: files created, automa added or not, what was left out (and why), open questions.
- **Base game mode only — offer the expansions**: if the game has expansions not yet declared in its `game.yml`,
  ask with one `AskUserQuestion` (`multiSelect: true`, the expansions with BGG ids, plus *None for now*) which
  ones to add. Each chosen expansion is then added by its own run of this skill in **expansion mode**
  (`/add-game <expansion name> <bgg id>`), one at a time; per the token budget, suggest `/compact` or a new
  session before each run. No expansion run asks about other expansions.
- Do not commit or push unless the user asks.
