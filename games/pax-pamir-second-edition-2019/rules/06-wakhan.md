# Wakhan (solo and two players)

Wakhan is an automated opponent for one or two human players. It is **not cooperative**: only one player — or
Wakhan — wins.

## Setup changes

- Wakhan counts as a player for the size of the court piles.
- Shuffle the 24 **AI cards** into a face-down deck.
- Wakhan uses a spare set of cylinders and has no loyalty dial: her gifts go on her aid card. She sits to the right
  of the player who chose loyalty last and **takes the first turn**.

## General rules

- She pays every cost, bribes included, and always uses optional ("may") abilities.
- She is loyal to **every** coalition: she may hold patriots and prizes of several coalitions, and her gifts count
  for all of them.
- Her **pragmatic loyalty** is the leftmost loyalty on the current AI card that no other player shares. It sets the
  blocks she places, moves and fights with. To check whether she rules a region, count her tribes plus her largest
  group of armies of a single coalition there.
- When she must choose a suit, she picks the favored suit. If she must pay for a leveraged card without rupees, she
  owes nothing more.
- **Card priority** (when she must choose a court card): an opponent's card, then the favored suit, a patriot of
  the dominant coalition, a card with a prize of the dominant coalition, another patriot, a leveraged card, the
  highest rank, the highest card number.

## Her turn

1. Draw an AI card onto the AI discard pile (if the deck is empty, reshuffle all AI cards, that one included). Use
   that card and the **back of the next AI card** to take her decisions.
2. **Ambition**: if buying a Dominance Check would give her the most points or the win, she does that.
3. Otherwise she goes down the action list of the AI card, taking each valid action until she has taken two, and
   starts again from the top if needed. Favored-suit actions are bonus actions, as for players.
4. Then she uses each unused court card for a bonus action, from left to right, taking the leftmost valid action.

## Radicalize

Instead of purchase and play, she has a single core action: **radicalize** — buy a market card and play it at once.
She follows the card's specific instructions if any. If a Dominance Check is in the market, she buys it only if it
makes her score the most; otherwise she takes the cheapest patriot of the dominant coalition, or the cheapest card
with the most army/road icons (with no dominant coalition: the most spy/tribe icons). Else the **red arrow** on the
back of the next AI card picks the row and the **black arrow** the column; an invalid choice moves to the next card
on the left, then the same space of the other row. If she cannot pay the bribe, she discards the card. The red arrow
also says which end of her court gets the card (top: left, bottom: right).

## Her card actions

- **Gift**: the cheapest space she can afford. **Build**: as many armies as she can, in the first region of the AI
  card's region list that she rules.
- **Betray**: the highest-priority card with a prize where she has a spy; she always keeps the prize.
- **Battle**: the first listed region where another player has tribes, armies or roads and she has an army
  (tribes first, then armies, then roads); otherwise a court card where both she and another player have spies.
- **Tax**: from players first (richest first), else from the market (leftmost cards first).
- **Move**: armies only, without needing roads, towards adjacent regions with other players' tribes; never if it
  would cost her a ruler token.
- **Cleanup discards**: non-political cards first, then non-patriots, non-leveraged, cards with more enemy spies,
  fewest spies, lowest rank, not in the favored suit, lowest card number.

## Scoring

Wakhan scores like a player. Being loyal to every coalition, she always competes for influence in a successful
Dominance Check.
