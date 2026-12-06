# Movement and noise

Characters and Intruders only stand in **Rooms**. Corridors join Rooms; nobody ever stops in a Corridor. Two Rooms
are neighbours when a Corridor joins them, unless a Closed Door blocks it.

## Moving

After entering a Room:

1. If it was face down, flip it and reveal its Exploration token.
2. If the Room is **empty** (no Character, no Intruder), make a **Noise roll**. Entering an occupied Room needs none.

Special Rooms (Hibernatorium, Cockpit, Engines) count as explored from the start.

## Exploration tokens

Turn the Room tile so the token's number faces the Item Counter printed next to it: that many Items can be searched
there (not in the Nest nor the Room Covered with Slime). Then apply the token's effect and remove it from the game:

- **Silence**: no Noise roll. A Slimed Character treats it as Danger.
- **Danger**: no Noise roll. Intruders in neighbouring Rooms (not in Combat) all move in; if there are none, put a
  Noise marker in every free Corridor of this Room.
- **Slime**: your Character gets a Slime marker.
- **Fire**: put a Fire marker here.
- **Malfunction**: put a Malfunction marker here.
- **Door**: put a Closed Door in the Corridor you came through.

## Noise roll

Roll a Noise die:

- **1 to 4**: put a Noise marker in the Corridor of that number connected to your Room (a Technical Corridor entrance
  means the Technical Corridors space). If that Corridor already has one, an **Encounter** happens instead.
- **Danger**: as the Danger token above. Intruders moved by Danger do not ignore Closed Doors.
- **Silence**: nothing, unless you are Slimed (then Danger).

A Corridor never holds more than one Noise marker. A Noise marker covers the whole Corridor, Doors or not.

## Technical Corridors

Characters can't use them (except with the Mechanic's card or the Technical Corridor Plans). A Noise marker on the
Technical Corridors space counts at every entrance. An Intruder entering an entrance leaves the board: its Injuries
are discarded and its token returns to the bag. Doors never go in Technical Corridors.

## Markers

- **Slime**: at most one per Character. Removed by Clothes or the Shower Room.
- **Fire**: a Character ending a turn here takes 1 Light Wound; Intruders here take 1 Injury in the Event Phase. One
  per Room. Needing a 9th Fire marker blows up the ship.
- **Malfunction**: blocks the Room Action (Search still works) and any Computer there. Never in the Nest or the
  Room Covered with Slime. Needing a 9th one destroys the ship. It never changes an Engine's status.
- **Doors**: Open (no token), Closed (standing) or Destroyed (lying, can't be closed again except with the Plasma
  Torch). A Closed Door blocks movement and grenades; Intruders trying to pass destroy it and stay put. If no Door
  token is left, move any non-destroyed one.

If an Adult must be placed and all 8 are on the board, every Adult not in Combat leaves (tokens back into the bag),
then the new one is placed.
