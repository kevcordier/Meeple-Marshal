# Actions

## Planning

- Each character places both pawns (at least 1 if an effect removes one). Pawns of several characters can share an
  action: stack them, the top pawn's owner **resolves** it and gets every reward and consequence.
- **Requirements** are checked when planning: resources (taken from Available Resources and put on the action),
  built Items, explored terrain, Weapon level. Future Resources can never be used.
- **Neutral pawns** (from Items, cards, tokens) only support: red = Hunt, brown = Build, grey = Gather, green =
  Explore. An action cannot be done with neutral pawns alone.
- Tokens on an action space apply to the next action of that type: **Time-consuming** (+1 pawn), **Reroll** (reroll
  a success), **Greater danger** (+1 beast strength on Hunt), **Additional wood** (+1 wood on Build).

## Resolving

Actions are resolved left to right as on the board. Changes made by cards during the phase only apply afterwards,
except: the Shelter flips the Camp token at once, Determination tokens, lost resources, wounds and track levels
apply immediately.

### Action dice

Build, Gather and Explore with **1 pawn** (or 1 pawn short of the sure number): roll that action's 3 dice.

- **Wound die**: 1 wound or nothing.
- **Success die**: success, or failure and **2 Determination tokens**.
- **Adventure die**: "?" draws an Adventure card of that color (top half), or nothing.

An Adventure token on the deck forces one card even without a "?".

### Distance

Gather and Explore cost **1 extra pawn per tile crossed** between the camp and the target, over a fully explored
path.

## Threat

1 or 2 pawns as shown + the cost: automatic success, gain the reward and discard the card. **Wreckage** cards: 1 pawn
for the small reward or 2 for the big one; pushed off without penalty.

## Hunt

Exactly **2 pawns**, once per Beast in the Hunting deck (beasts enter it when tiles with a beast symbol are
explored). Fight the top Beast:

1. Wounds = strength − Weapon level (temporary bonuses allowed).
2. Lower the Weapon level as shown (1 wound per missing level).
3. Gain the food, then the fur (Future Resources).
4. Lower the Palisade if shown, then apply other effects.

A Hunt always counts as successful.

## Build

1 pawn + brown dice, or 2 pawns. Failure returns the resources.

- **Shelter**: wood or fur (not mixed), cost by player count; once built it is never lost. One attempt per round.
- **Roof / Palisade**: need a Shelter (built or natural), same cost, +1 level per action, may be repeated in a round.
- **Weapons**: 1 wood, +1 level per action.
- **Inventions**: meet the card's terrain, Item and resource requirements; each once per round and built only once
  (personal ones by their owner). Built cards go to Future Resources and flip at the end of the phase. An Item
  flipped back stays usable this round, then must be rebuilt.

## Gather

1 pawn + grey dice, or 2 pawns, on a source **outside** the camp tile: gain 1 food or wood (2 with a matching bonus
token). Each source once per round; exhausted sources cannot be gathered.

## Explore

1 pawn + green dice, or 2 pawns, on an unexplored space next to an explored tile (each space once per round). On a
success place the top Island tile and:

1. cover its **terrain** on every Invention needing it;
2. add the top Beast card to the **Hunting deck** if it shows a beast, and shuffle it;
3. apply the next **totem** effect of the Scenario sheet;
4. draw its **Discovery tokens** (Future Resources).

Some scenarios add special locations explored the same way.

## Mystery cards

When told to draw, reveal cards until one of the allowed types (treasure, creature, trap) appears, resolve it, then
choose to stop or go on, up to the allowed number of each type. Cards of other types are shuffled back.

## Arrange Camp

1 pawn: 2 Determination tokens and morale +1 (4 players: one or the other). Up to twice per character per round.

## Rest

1 pawn: heal 1 wound (not special wounds). Up to twice per character per round.

## Night outside the camp

Some cards make a character spend the night away: what they gained during that action stays with them, they ignore
the weather, suffer 1 wound without natural shelter, and must eat their own food (2 wounds without).
