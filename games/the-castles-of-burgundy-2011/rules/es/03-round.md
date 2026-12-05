# Desarrollo de una ronda

## Fases y rondas

La partida dura 5 fases (A–E). Cada fase tiene 5 rondas, es decir, 25 rondas en total.

Al **inicio de cada fase**:

1. Salvo en la fase A, devuelve a la caja todas las losetas hexagonales que queden en el tablero. Las losetas de
   mercancía se quedan en sus depósitos.
2. Llena cada espacio hexagonal de los seis depósitos numerados con una loseta al azar del color correspondiente, boca
   arriba, y llena el depósito negro con losetas de reverso negro.
3. Coloca boca arriba las 5 losetas de mercancía de la fase en los 5 espacios de ronda.

## Cada ronda

1. Todos lanzan sus 2 dados; el jugador inicial lanza también el dado blanco. Lanzar a la vez permite que todos
   planifiquen.
2. El jugador inicial mueve la siguiente loseta de mercancía de los espacios de ronda al depósito que indica el dado
   blanco. Después, el dado blanco ya no se usa en esa ronda: nunca sirve para una acción y no puede modificarse con
   trabajadores.
3. Los jugadores juegan su turno en el orden del puente: empieza el marcador más cercano al final del puente y, en una
   pila, el marcador de arriba juega primero.

Las mercancías que quedan en los espacios de ronda indican cuántas rondas faltan en la fase.

## Tu turno

Tienes **dos acciones, una por dado**, en cualquier orden. Puedes realizar la misma acción dos veces. Pon cada dado
usado sobre el retrato del duque de tu tablero.

Los **trabajadores** pueden modificar un dado en cualquier momento: devuelve una ficha para subir o bajar el resultado
en 1; del 6 se pasa al 1 y viceversa. Puedes gastar varios en el mismo dado.

Además, una vez por turno, antes, entre o después de tus acciones, puedes **comprar una loseta del depósito negro** por
2 monedas de plata y ponerla en un espacio de almacén vacío.

## Las cuatro acciones

### Tomar una loseta hexagonal

Toma una loseta a tu elección del depósito que corresponde al dado y ponla en un **espacio de almacén** vacío (los 3
espacios de la parte inferior izquierda de tu tablero). Nunca la pongas directamente en tu ducado. Si los 3 espacios
están ocupados, descarta primero a la caja una loseta almacenada.

### Colocar una loseta hexagonal

Mueve una loseta almacenada a un espacio vacío de tu ducado que tenga **el mismo color** y **el número del dado**. Debe
tocar una loseta ya colocada (la primera va junto a tu castillo inicial). Las losetas colocadas nunca se mueven.
Después resuelve el efecto de la loseta (consulta *Losetas hexagonales*).

### Vender mercancías

Vende toda la pila de mercancías del color que indica el dado (entera, aunque prefieras quedarte alguna). Pon las
losetas boca abajo en tu espacio de mercancías vendidas y toma **1 moneda de plata** (sea cual sea el número de
losetas) más **2, 3 o 4 puntos por loseta** con 2, 3 o 4 jugadores.

### Tomar 2 trabajadores

Con cualquier resultado del dado, toma 2 fichas de trabajador de la reserva.
