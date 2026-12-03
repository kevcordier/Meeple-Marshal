# Brotes y pánico

## Brotes

Cuando una ciudad con 3 cubos de un color debería recibir otro cubo de ese color, sufre un **brote**:

1. Avanza una casilla el marcador de brotes.
2. Sube un nivel el **nivel de pánico** de la ciudad (siguiente pegatina de pánico).
3. Cada personaje que esté en la ciudad recibe una **cicatriz**.
4. Pon 1 cubo de ese color en cada ciudad conectada. Una ciudad conectada que ya tenga 3 cubos de ese color sufre a
   su vez un brote (una reacción en cadena), una vez terminado el brote actual.

Al resolver una carta de Infección (o una Epidemia), cada ciudad sufre un brote solo **una vez**: las reacciones en
cadena se saltan las ciudades que ya han sufrido un brote. Una ciudad puede tener hasta 3 cubos de **cada** color.

Si el marcador de brotes llega a la **última casilla** del contador, la partida se pierde. El brote que la alcanza se
resuelve igualmente por completo, pero las reacciones en cadena posteriores no ocurren nunca; cuando varias ciudades
sufrirían un brote en cadena, los jugadores eligen el orden.

## Niveles de pánico

Cada brote sube el nivel de pánico de la ciudad. La primera vez, poned la pegatina de nivel 1 en la casilla de pánico
de la ciudad; luego cubridla con el nivel siguiente cada vez. Los efectos se acumulan.

| Nivel | Estado | Efecto |
| --- | --- | --- |
| 1 | Inestable | Sin efecto. |
| 2–3 | Disturbios | Ni Vuelo directo ni Vuelo chárter hacia o desde la ciudad. Su centro de investigación se destruye y no se puede construir ninguno allí. |
| 4 | Colapsando | Descarta 1 carta del color de la ciudad para entrar En coche/ferry. |
| 5 | Caída | Descarta 2 cartas del color de la ciudad en total para entrar En coche/ferry. |

- Cuando una ciudad llega al nivel 2, retirad su centro de investigación; si tenía una pegatina de centro de
  investigación inicial, cubridla con una pegatina de **centro de investigación destruido**.
- Un personaje que esté en una ciudad cuando **cae** se pierde.
- Una ciudad que ya está en el nivel 5 y vuelve a sufrir un brote no recibe pegatina, pero el brote ocurre con
  normalidad.

## Cicatrices

Un personaje en una ciudad que sufre un brote recibe una **cicatriz**: el grupo elige una pegatina de cicatriz
disponible y la pone en un hueco de cicatriz libre de la carta de personaje. Las cicatrices son desventajas
permanentes (menos cartas en mano, un coste extra para curar, una acción perdida en una región…). Un personaje puede
tener la misma cicatriz dos veces.

## Personajes perdidos

Un personaje se **pierde** si debe recibir una cicatriz sin hueco libre, o si está en una ciudad cuando cae.
Destruid (romped) la carta de personaje: no se puede jugar ni en esta partida ni en ninguna posterior. Su jugador
entonces:

- descarta toda su mano;
- toma la carta de **Civil** correspondiente a su peón: sin habilidad especial ni mejoras;
- mueve su peón a una ciudad con centro de investigación (Atlanta si no hay ninguno) y sigue con su turno,
  conservando las acciones que le queden.

Un Civil que fuera a recibir una cicatriz descarta en su lugar su mano y se mueve a un centro de investigación.
