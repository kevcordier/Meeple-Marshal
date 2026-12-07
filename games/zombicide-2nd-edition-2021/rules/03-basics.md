# The basics

## Zones

- An **Actor** is a Survivor or a Zombie.
- A **building Zone** is a room bounded by walls; a building may span several rooms and tiles.
- A **street Zone** is bounded by linear markings, walls and the board edge, and may straddle several tiles.

## Line of Sight

- In the street, Actors see in straight lines parallel to the board edges (never diagonally), until a wall or the
  board edge.
- In a building, an Actor sees only the Zones that share an opening with their room, 1 Zone away at most.
- From a building, a Survivor sees any number of street Zones in a straight line; from the street, sight goes only 1
  Zone into a building.
- **Closed doors** block Line of Sight.

## Movement

Actors move to a Zone sharing an edge with theirs (corners don't count). Moving between a building and the street,
or between two rooms, needs an opening such as an open door. A closed door must be opened first.

## Equipment cards

- **Melee** weapons have Range 0 and are used with Melee Actions. **Ranged** weapons have a Range such as 0-1 or 1-3
  and are used with Ranged Actions (even at Range 0).
- Ranged weapons never run out of ammo. Their **Bullets** or **Shells** symbol tells which *Plenty of* card gives
  them re-rolls.
- A **Door** symbol means the Equipment can open doors. A noisy symbol next to the Combat or Door symbol means that
  use makes Noise.
- Combat values: **Range** (min–max Zones), **Dice** rolled, **Accuracy** (each die at or above it hits),
  **Damage** per hit (hits don't add up on one target), and **Dual**: two identical Dual weapons in both Hands fire
  together with one Action, at the same Zone.

## Noise

- Each attack or door opened with noisy Equipment adds **one** Noise token in the Survivor's Zone, however many dice
  or weapons were used. The token stays in that Zone.
- **Each Survivor miniature also counts as 1 Noise.**
- All Noise tokens are removed in the End Phase.

## Adrenaline and Danger Levels

Each Zombie killed gives 1 Adrenaline Point (AP), 5 for an Abomination; Objectives and some items give more. The
Danger Bar has four Levels, each unlocking a Skill (Skills add up):

| Level | AP | Gain |
| --- | --- | --- |
| Blue | 0 | Starting Skill |
| Yellow | 7 | A 4th Action |
| Orange | 19 | One of 2 Skills |
| Red | 43 | One of 3 Skills |

The downside: Zombie cards are read at the **highest Danger Level of any Survivor**, so stronger Survivors draw
bigger hordes.

## Inventory

A Survivor carries up to 5 Equipment cards: **2 Hand** slots and **3 Backpack** slots. Only cards in Hand can be
used, unless a card says it works in the Backpack (like *Plenty of Bullets*). Cards may be discarded at any time, for
free, even during another player's Turn.
