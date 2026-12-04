# Tactical action

A tactical action has five steps, in order. You may skip any of them (for example produce without moving).

## 1. Activation

Take a command token from your **tactic pool** and place it in a system: it becomes the **active system**. You cannot
activate a system that already holds one of **your** tokens (other players' tokens do not matter), nor act without a
token in your tactic pool.

## 2. Movement

Move any of your ships into the active system, each up to its **move** value:

- A ship must **end** its move in the active system.
- It cannot pass through a system containing **another player's ships**.
- Nothing can leave a system holding **one of your command tokens**.

Ships with **capacity** carry fighters and ground forces (in any mix), and may pick them up in systems they pass
through that hold none of your tokens. In space, your fighters and ground forces can never exceed the total capacity
of your ships in that system; excess units are destroyed (during combat this is checked only at its end).

**Space cannon offense**: after movement, every player may fire the *Space Cannon* of their units in the active
system at the active player's ships there; the active player may fire too.

## 3. Space combat

If another player has ships in the active system, fight. The active player is the **attacker**. Each round:

1. **Anti-fighter barrage** (first round only): hits only destroy fighters.
2. **Announce retreat**: either player may announce one (the defender first); it happens at the end of the round.
3. **Combat rolls**: one die per ship (several with burst icons). Each result **equal to or higher** than the
   unit's combat value is a hit.
4. **Assign hits**: each player destroys one of their own ships per hit received. A unit with **Sustain Damage**
   may instead become damaged (laid on its side) to cancel one hit.
5. **Retreat**: a player who announced it moves all their ships to an **adjacent** system with no enemy ships that
   holds one of their planets or units, placing a command token there from reinforcements if needed.

Repeat until only one side has ships left (it **wins** the combat) or one side has retreated.

## 4. Invasion

1. **Bombardment**: your units with *Bombardment* may roll against ground forces on planets of the system (not on a
   planet protected by a *Planetary Shield*).
2. **Commit ground forces**: land ground forces from the space area onto planets.
3. **Space cannon defense**: the defender's PDS on an invaded planet may fire at the landing ground forces.
4. **Ground combat**: on each contested planet, roll and assign hits round after round until one side is gone.
5. **Establish control**: you gain each planet where you still have ground forces. Take its card **exhausted**;
   enemy structures there are destroyed.

If you control a planet with none of your units on it, mark it with a control token.

## 5. Production

If you have units with **Production** (space docks) in the active system, produce units by spending resources equal
to their total cost. A space dock's production value limits how many units it makes (fighters and infantry come two
per cost but each counts). Ships appear in the space area, ground forces on the dock's planet.

A space dock in a system with enemy ships is **blockaded**: it can only produce ground forces.

## Anomalies and wormholes

- **Asteroid field**: ships cannot move through or into it.
- **Supernova**: ships cannot move through or into it.
- **Nebula**: ships may end their move there but not pass through; a ship leaving it has move 1; a **defender** in
  a nebula adds +1 to its combat rolls.
- **Gravity rift**: a ship moving out of or through it gains +1 move, then rolls a die; on 1–3 it is destroyed.
- **Wormholes**: systems with the same wormhole (alpha or beta) are adjacent to each other.

## Unit abilities

- **Space Cannon X (xN)**: roll N dice, hits on X or more. Also used in defense of a planet.
- **Bombardment X**: rolled at the start of an invasion against ground forces.
- **Anti-Fighter Barrage X**: rolled in the first round of space combat; hits only fighters.
- **Sustain Damage**: cancel one hit by damaging the unit; repaired in the status phase.
- **Planetary Shield**: the planet cannot be bombarded.
- **Production X**: maximum number of units produced.
