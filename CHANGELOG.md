# Changelog

## v0.10.0 - 2026-12-28

### Features
- Expansions can raise the number of players a game supports.

### Fixes
- Negative scores can be entered from a phone keyboard (score sheet and round tracker).

### Games
- Added On Mars.
- Added Age of Innovation.
- Added Food Chain Magnate, with its expansion.
- Added Underwater Cities, with its expansions.
- Added Cthulhu: Death May Die, with its expansions.
- Added Pax Pamir: Second Edition.

## v0.9.3 - 2026-12-10

### Fixes
- Large libraries load faster and use less memory (library page and game picker).

## v0.9.2 - 2026-12-10

### Fixes
- The rules search index uses less memory.

## v0.9.1 - 2026-12-09

### Fixes
- Game data is cached for faster page loads.

## v0.9.0 - 2026-12-09

### Games
- Added Viticulture.
- Added Ticket to Ride Legacy.
- Added Heat.
- Added Everdell.
- Added Crokinole.
- Added Clank! Catacombs.
- Added Kanban EV.
- Added Hegemony.
- Added Barrage.

## v0.8.0 - 2026-12-08

### Features
- Game pages link to a form to request a new game.

### Games
- Added Terra Mystica.
- Added Wingspan.
- Added Too Many Bones.
- Added Llama.
- Added Bang!.

## v0.7.0 - 2026-12-08

### Features
- Rounds: games can define alternative round targets.
- Expansions: a game's expansion list shows two lines, the rest folds into an accordion.

### Fixes
- Accessibility: turn order is now announced to screen readers.

### Games
- Added Harmonies.
- Added Emblems.
- Added Z First Impact.
- Added The Old King's Crown.
- Added the Dice Throne games.

### Other
- The add-game skill uses fewer tokens.

## v0.6.0 - 2026-12-07

### Features
- A welcome modal introduces the app on first visit.
- A "back to top" link makes long pages easier to navigate.

### Games
- Added Orléans, with the Invasion, Trade & Intrigue and The Plague expansions.

## v0.5.0 - 2026-12-07

### Features
- Setup: filter random draws (e.g. Spirit Island spirits by complexity).
- Setup: ask for a target difficulty range; adversary levels and total difficulty are shown.
- Setup: a player can control several characters (two Spirits or two investigators).
- Solo: reaction-table bots can ask their own questions.
- Search: the most popular games of the week come first.
- Admin: sync a game with BoardGameGeek from its detail page.

### Games
- Added Root, with its Clockwork bots.
- Added Arkham Horror: The Card Game (2016 edition).
- Spirit Island: aspects, larger island and second adversary modules.

## v0.4.0 - 2026-12-06

### Fixes
- Rules: fixed rule search.

### Games
- Added Concordia.
- Added Sky Team, with its Turbulence expansion.
- Added Great Western Trail (Second Edition), with Rails to the North, the Simmental variant and its solo automa.
- Added Mage Knight: Ultimate Edition.
- Added Arkham Horror: The Card Game (Revised Edition).
- Added Clank! Legacy.
- Added A Feast for Odin.
- Added Scythe.

## v0.3.0 - 2026-12-06

### Features
- Plays: pick known players from a list and add bot players; improved automa for Wingspan Pocket.

### Games
- Added Wingspan Pocket, with its automa.
- Added Brass: Lancashire.
- Added 7 Wonders Duel.
- Added Eclipse: Second Dawn for the Galaxy.
- Added Nemesis.
- Fixed markdown display in the round draw panel.

### Other
- Deployment: added an Artifact Registry cleanup policy.
- Tooling: orchestrator results are no longer tracked in git.

## v0.2.0 - 2026-12-06

### Games
- Added Gaia Project.
- Added SETI.
- Added Twilight Struggle.
- Added The Lord of the Rings: Duel for Middle-earth.
- Added The Castles of Burgundy.
- Added Great Western Trail.
- Added Frosthaven.
- Added Gloomhaven: Jaws of the Lion.
- Added Through the Ages.

## v0.1.0 - 2026-12-05

### Features
- Better search filters: multi-select filters in the game browser and the random picker.
- Plays in progress are shown, and the "Choose for me" display was redesigned.

### Games
- Added Final Girl.

### Other
- BoardGameGeek and manual libraries are merged into a single list.
- Improved display on mobile.
- The language selector now shows flags.
- Accessibility fixes (contrast, labels, landmarks).
- Added missing app icons (favicon, touch and Android icons).

## v0.0.5 - 2026-12-05

### Other
- Friendly, translated error pages (page not found, unexpected error with a retry button), plus a static fallback when the app itself fails to load.
- BoardGameGeek library sync now has a cooldown, to limit calls to the BGG API.
- Fixed a loop of repeated account requests caused by the loading bar.

## v0.0.4 - 2026-12-05

### Fixes
- The "Powered by BoardGameGeek" badge is now shipped with the app, which fixes the build of v0.0.3 (never deployed). This release brings the v0.0.3 changes online.

## v0.0.3 - 2026-12-05

### Features
- Loading bar in the header while pages load.

### Games
- Terraforming Mars.

### Other
- Better search engine visibility: sitemap, robots.txt, page descriptions and link previews, one indexable URL per language (`?lang=`).
- Link to request a game import from the global search.
- Dev server reloads when shared types change.

## v0.0.2 - 2026-12-05

### Other
- Support the project on Ko-fi: link in the app footer, README badge and GitHub Sponsor button.

## v0.0.1 - 2026-12-05

### Features
- Accounts with BoardGameGeek catalogue import and links between base games and expansions.
- Library favourites, manual library actions and a per-game menu.
- Solo automa set up in the game mode step and seated in the turn order.
- The app is now called Meeple Marshal, with its own logo.
- Deployment to Google Cloud Run on each GitHub release, with a daily popularity compaction job.

### Games
- Lost Ruins of Arnak solo rival.
- Star Wars: Rebellion with Rise of the Empire.
- Dune: Imperium automa.
- Twilight Imperium: Fourth Edition.
- War of the Ring.

### Other
- The API is now reachable only through the web app.
- Release tooling: version bump, changelog and git tag.
