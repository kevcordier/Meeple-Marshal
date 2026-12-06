# Solitario: el Automa

En solitario te enfrentas al **Automa**, una rival artificial con reglas simplificadas (reglas en solitario de David
Studley y Lines J. Hutter). Sigues las reglas normales; la partida se juega como una de 2 jugadores, salvo donde ella
las modifica.

## Preparación

- Prepara una partida normal de 2 jugadores, pero el Automa **no** recibe carta de Nido normal **ni** cartas
  iniciales.
- Las cartas de Objetivo son **obligatorias**. Retira primero las 2 cartas de Objetivo marcadas como no compatibles
  con ella: «más puntos que todas las aves a su izquierda / mayor envergadura que todas las aves a su izquierda» y
  «capacidad de huevos no llena / límite de huevos exactamente 1».
- Coloca la carta de Nido del Automa en su zona con **1 huevo**, espacio a su derecha para su Bandada y un pequeño
  hueco para su Reserva de cartas de comida.
- Baraja las cartas del Automa **1 a 8** boca abajo como su mazo (las demás vuelven a la caja) y aparta la **carta
  superior boca abajo, sin mirarla**.
- Sortea quién empieza; tú y el Automa alternáis los turnos.

## Dificultad

- **Más fácil:** usa solo las cartas 1 a 6 y no apartes nunca ninguna carta.
- **Más difícil:** usa las cartas 1 a 8 pero sustituye las cartas 1, 2 y 3 por **1 HARD**, **2 HARD** y **3 HARD**.
  Para ajustar, sustituye solo la carta 1, o las cartas 1 y 2.

## El turno del Automa

Si su mazo está vacío, baraja **todas** sus cartas en un mazo nuevo y vuelve a apartar la carta superior sin mirarla.
Después revela la carta superior y resuelve sus 3 fases.

### 1. Ganar cartas

Por cada icono: **ganar comida** pone la carta superior del mazo de comida correspondiente en su Reserva; **meter
ave** toma el ave visible correspondiente del Suministro y la mete bajo su carta de Nido.

### 2. Jugar un ave

Si su Reserva tiene al menos tantas cartas de comida como el coste de la carta:

1. Descarta esas cartas de comida de su Reserva.
2. Quita su primer huevo, mirando su Nido y luego sus aves de izquierda a derecha. Juega el ave aunque no tenga
   huevos.
3. Añade un ave del Suministro a la derecha de su Bandada:
   - **Elección por objetivos:** un ave que cumpla ambos objetivos, si no uno de los dos, si no cualquier ave. Toda
     ave cuyo poder pueda meter cartas cumple el objetivo «al menos 1 carta metida debajo». Entre varias aves, toma la
     de **mayor límite de huevos**; si siguen empatadas, la primera en el **sentido de la flecha**.
   - **Elección por posición:** toma el ave en la posición del Suministro que indica la carta.

### 3. Poner huevos

Por cada icono de huevo (1 o 2), pone 1 huevo en la primera ave con hueco, empezando por su ave **más a la derecha**
(la más reciente). Si ninguna tiene hueco, el huevo va a su Nido; si su Nido está lleno, se pierde.

## Los poderes y el Automa

Los poderes de sus aves nunca se activan ni te afectan. Tus poderes que miran la Bandada de otro jugador pueden usar
la suya. Cuando uno de tus poderes da algo a **todos los jugadores**, en su lugar ella mete 1 carta de la pila de
descarte bajo su Nido (nada si la pila de descarte está vacía).

## Su puntuación

El final se desencadena como siempre. Gira su carta de Nido:

| Qué | Puntos |
| --- | --- |
| Cada ave de su Bandada | 3 |
| Cada huevo en su Nido | 3 |
| Cada huevo en sus aves | 1 |
| Cada carta metida bajo su Nido | 1 |
| Cada carta de Objetivo | 1 por huevo sobre el tipo de ave que muestra |

Para el objetivo de cartas metidas, cada una de sus aves cuyo poder puede meter cartas cuenta como si tuviera una.

## En la aplicación

El panel del Automa sustituye a su mazo y muestra cada carta completa. Los mazos de comida y los huecos de ave del
Suministro se numeran del 1 al 4 desde la izquierda. Al empezar y en cada nuevo barajado, la aplicación aparta
ella misma una carta sin mostrarla: su mazo tiene 7 cartas. Elige el número de cartas HARD antes de empezar; el nivel fácil se
juega con las cartas físicas.
