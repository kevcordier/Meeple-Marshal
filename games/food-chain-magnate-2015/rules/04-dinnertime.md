# Dinnertime

No decisions here: just follow the steps. Houses go out to eat in increasing house number order. A house with no
demand stays home.

## Which restaurant?

A chain can serve a house if it has a restaurant connected to the house by road (starting from any road next to the
house or its garden) **and** the stock to serve the **whole** order. There is no range limit.

Among those chains, the house picks the lowest **unit price + distance**. Distance is the number of tile borders
crossed by road to the nearest entrance; a restaurant on the same tile counts 0. The number of items ordered does not matter.

- Tie: the chain with **more waitresses** wins.
- Still tied: the chain **earlier in turn order** wins.

## Unit price

Base **$10**, −$1 per pricing manager, −$3 per discount manager, +$10 per luxuries manager, −$1 with the *first to
lower prices* milestone. Example: 2 pricing managers and 1 discount manager → $5. Bonuses (marketing milestones,
CFO) never change the unit price.

## Getting paid

The chosen chain sells the whole order: the demand tokens and the goods are discarded.

- Each item earns the unit price, plus **$5** if you hold the matching *first … marketed* milestone.
- A house with a **garden** pays **double the unit price**; the bonus is not doubled. Example: a burger and 2 beers
  to a garden house, at a $20 price, with the burger bonus: burger 2×20+5 = $45, beers 2×40 = $80, total **$125**.
- If a chain runs out of goods, later houses choose among the others.

After all houses: each **waitress** earns **$3** ($5 with the waitress milestone). Then the **CFO** (or the *first
to have $100* milestone) adds **50%** of everything you earned this round, tips included, rounded up.

## Bank break

When the bank cannot pay, it **breaks**:

- **First time**: everyone reveals their reserve card. Add all their money to the bank. The CEO slot count shown most
  often becomes every CEO's size from the next round (ties: the higher number). Keep the reserve card under your CEO
  as a reminder.
- **Second time**: finish paying for this dinnertime (write IOUs on paper if needed). There is no payday: the game is over.
