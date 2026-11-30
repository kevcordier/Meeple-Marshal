# Wall-tiling

Players can resolve this phase at the same time.

## Moving tiles to the wall

Go through your pattern lines from top to bottom. For each **complete** line, move its rightmost tile to the space of
the same color in the same row of your wall, and score it at once. Then discard the other tiles of that line to the
box lid. Incomplete pattern lines keep their tiles.

## Scoring a tile

- If the new tile has **no neighbor** horizontally or vertically, score **1 point**.
- Otherwise:
  - if tiles are linked to it horizontally, count the whole horizontal run, the new tile included, and score that
    many points;
  - if tiles are linked to it vertically, count the whole vertical run, the new tile included, and score that many
    points as well.

A tile touching both a row and a column of tiles therefore scores twice; its own space counts in both runs.

## Floor penalties

After moving all your tiles, lose the points shown above each occupied space of your floor line:
**-1, -1, -2, -2, -2, -3, -3** (up to -14 in total). Your score can never go below 0.

Then discard the floor tiles to the lid. The starting player marker counts as a tile in your floor line, but you keep
it in front of you instead of discarding it: you start the next round.

## Preparing the next round

If no one has completed a horizontal line of 5 tiles, the holder of the starting player marker refills every Factory
display with 4 tiles from the bag. When the bag is empty, put all the tiles from the lid back in it and keep filling.
If tiles run out again with nothing left in the lid, start the round anyway with partly filled displays.
