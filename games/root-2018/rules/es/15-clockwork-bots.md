# Bots de Los Cachivaches (expansiones Los Cachivaches)

Los bots sustituyen facciones para completar una partida o jugar en solitario o cooperativo. Los Cachivaches traen la
Mechanical Marquise 2.0, Electric Eyrie, Automated Alliance y Vagabot; Los Cachivaches 2 traen Logical Lizards, Riverfolk
Robots, Drillbit Duchy y Cogwheel Corvids. El turno de cada bot se resume en el panel de bots de la página *Jugar*.

## Cambios a la Ley

- Los bots fabrican objetos sin piezas de artesanía (el objeto debe estar en la reserva), puntúan solo **1 punto** y nunca
  fabrican efectos persistentes.
- Al recibir impactos, un bot retira sus fichas antes que sus edificios y elige al azar entre tipos de edificio.
- Los bots nunca activan cartas de Dominio.

## Cómo deciden los bots

- **Carta de orden**: cada turno el bot revela una carta; «ordenado» significa del palo de esa carta.
- **Prioridad de claros**: si queda una elección, el bot apunta al claro con mejor **marcador de prioridad** (1 es el más
  alto, 12 el más bajo). Si un objetivo no es legal, prueba el siguiente.
- **Prioridad de jugadores**: si queda una elección, apunta al jugador de mayor prioridad de preparación (la Marquesa primero).
- **Orden de acciones**: varias acciones se resuelven de mayor a menor prioridad (en los movimientos, según el claro de origen).
- **Torpeza manual**: los bots no tienen mano. Quitar una carta a un bot equivale a robar una; dar una carta a un bot la
  descarta y el bot puntúa 1.
- **Odia las sorpresas**: no se pueden jugar cartas de Emboscada contra bots.

## Preparación con bots

Colocad los 12 marcadores de prioridad según el esquema de vuestro mapa, sustituid facciones por sus bots y elegid para cada
bot dificultad (fácil, normal, desafiante, pesadilla) y rasgos. Con 1 o 2 humanos, retirad las cartas de Dominio; los
humanos roban 3 cartas, los bots ninguna.

## Juego cooperativo

Retirad las cartas de Dominio. Los humanos ganan si **cada uno** llega a 30 puntos antes que cualquier bot. Los bots no se
atacan entre sí; los humanos siguen siendo enemigos entre ellos.

## Mapas

- Lago: los bots usan el Ferri como si un camino lo uniera con cada claro costero, y puntúan 1 en vez de robar.
- Montaña: los bots tratan los caminos cerrados como caminos y nunca los abren; el Paso gana todos los empates de prioridad.
