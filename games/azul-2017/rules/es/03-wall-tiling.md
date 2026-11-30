# Alicatado del muro

Los jugadores pueden resolver esta fase a la vez.

## Pasar azulejos al muro

Recorre tus líneas de patrón de arriba abajo. Por cada línea **completa**, mueve su azulejo más a la derecha a la
casilla del mismo color en la misma fila de tu muro y puntúalo de inmediato. Después descarta los demás azulejos de esa
línea en la tapa de la caja. Las líneas de patrón incompletas conservan sus azulejos.

## Puntuar un azulejo

- Si el nuevo azulejo **no tiene vecinos** en horizontal ni en vertical, gana **1 punto**.
- Si no:
  - si hay azulejos unidos a él en horizontal, cuenta toda la hilera horizontal, incluido el nuevo, y gana esos
    puntos;
  - si hay azulejos unidos a él en vertical, cuenta toda la hilera vertical, incluido el nuevo, y gana también esos
    puntos.

Así, un azulejo que toca a la vez una fila y una columna de azulejos puntúa dos veces; su propia casilla cuenta en
ambas hileras.

## Penalizaciones del suelo

Tras mover todos tus azulejos, pierde los puntos indicados sobre cada casilla ocupada de tu línea de suelo:
**-1, -1, -2, -2, -2, -3, -3** (hasta -14 en total). Tu puntuación nunca baja de 0.

Luego descarta los azulejos del suelo en la tapa. La ficha de jugador inicial cuenta como un azulejo en tu línea de
suelo, pero la dejas delante de ti en lugar de descartarla: empiezas la siguiente ronda.

## Preparar la siguiente ronda

Si nadie ha completado una fila horizontal de 5 azulejos, quien tenga la ficha de jugador inicial llena cada factoría
con 4 azulejos de la bolsa. Cuando la bolsa se vacía, mete en ella todos los azulejos de la tapa y sigue llenando. Si
vuelven a faltar azulejos y la tapa está vacía, empieza la ronda igualmente con factorías a medio llenar.
