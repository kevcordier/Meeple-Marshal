# Clockwork bots (Clockwork Expansions)

Bots replace factions to fill a game or to play solo or cooperatively. The Clockwork Expansion brings the Mechanical
Marquise 2.0, Electric Eyrie, Automated Alliance and Vagabot; The Clockwork Expansion 2 brings the Logical Lizards,
Riverfolk Robots, Drillbit Duchy and Cogwheel Corvids. Each bot turn is summarised in the bot panel of the *Play* page.

## Changes to the Law

- Bots craft items without crafting pieces (the item must be in the supply), score only **1 point**, and never craft
  persistent effects.
- Taking hits, a bot removes its tokens before its buildings, and picks among building types at random.
- Bots never activate dominance cards.

## How bots decide

- **Order card**: each turn the bot reveals a card; "ordered" means matching that card's suit.
- **Clearing priority**: when a choice remains, the bot targets the clearing with the best **priority marker** (1 is
  highest, 12 lowest). If a target is illegal, it tries the next one.
- **Player priority**: when a choice remains, it targets the player with the highest setup priority (Marquise first).
- **Order of actions**: several actions resolve from highest to lowest priority (for moves, by origin clearing).
- **Poor Manual Dexterity**: bots have no hand. Taking a card from a bot means drawing one; giving a card to a bot
  discards it and the bot scores 1.
- **Hates Surprises**: ambush cards can't be played against bots.

## Setup with bots

Place the 12 priority markers as the chart of your map shows, replace any factions by their bots, and choose each bot's
difficulty (easy, default, challenging, nightmare) and traits. With 1 or 2 humans, remove the dominance cards; humans
draw 3 cards, bots none.

## Cooperative play

Remove the dominance cards. The humans win if **each** of them reaches 30 points before any bot does. Bots don't target
each other; humans still treat each other as enemies.

## Maps

- Lake: bots use the Ferry as if a path linked it to every coastal clearing, and score 1 instead of drawing.
- Mountain: bots treat closed paths as paths and never open them; the Pass wins every priority tiebreak.
