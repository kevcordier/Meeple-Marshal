# Desarrollo de una ronda

Cada ronda tiene cuatro fases: **Flip**, **Recuento de fama**, **Mercado** y **Limpieza**.

## 1. Flip

Todos juegan a la vez. Baraja tu mazo boca abajo y revela cartas una a una, colocándolas en una cuadrícula de
3 columnas por 2 filas, de izquierda a derecha, primero la fila superior.

- Algunas habilidades se activan en cuanto se coloca la carta, antes de revelar la siguiente.
- Sigue hasta llenar las 6 casillas. Las cartas sobrantes se quedan boca abajo en tu mazo.
- Si tu mazo se agota antes, coloca tantas cartas como puedas.
- Algunas habilidades cambian el número de cartas de tu cuadrícula.
- Salvo que se indique lo contrario, una carta solo afecta a tu propia cuadrícula.
- Las habilidades que se activan a la vez se resuelven de izquierda a derecha, primero la fila superior.

## 2. Recuento de fama

Cada uno suma la fama de su cuadrícula y marca el total colocando la carta de referencia sobre la carta de fama, con
la flecha en el total. Ese total no cambia hasta que lo gastes en la fase de Mercado.

Si al menos un jugador llega a **30 de fama**, quien tenga más toma la carta de **Premio de la crítica** (3 de fama
extra en el último Flip). Si varios jugadores con 30 o más empatan en el máximo, la carta vuelve a la caja. En
cualquier caso, se desencadena el final de la partida.

## 3. Mercado

Empezando por el jugador inicial y en sentido horario, cada jugador realiza **hasta dos acciones**: dos acciones
distintas, la misma dos veces o menos.

### Contratar un Toon

Toma una carta del mercado y paga la fama que indica la carta de precio que tiene encima. La carta va a tu mazo de
cartas no reveladas (se barajará en la próxima ronda).

### Despedir un Toon

Paga **5 de fama** para retirar una carta boca arriba de tu propia cuadrícula. Sale de tu mazo para siempre: colócala
boca arriba junto a él.

- Las cartas de tu mazo o boca abajo en tu cuadrícula no pueden despedirse.
- Solo puedes despedir cartas de tu propia cuadrícula.
- No puedes despedir si tienes menos de 4 cartas entre mazo y cuadrícula.

La fama nunca se recalcula durante esta fase, y la que no se gasta se pierde al final de la ronda.

### Reponer el mercado

Tras las acciones de cada jugador, si el mercado tiene menos de 5 cartas, revela cartas Toon hasta volver a tener 5 y
ordénalo de nuevo por rango (el más bajo a la izquierda).

- Si el mazo de Toons está vacío, no se añaden más cartas: las que quedan pasan bajo las cartas de precio más caras,
  siempre ordenadas por rango.
- Si el mercado también se vacía, termina la ronda y pasa al último Flip.

## 4. Limpieza

- Cada uno devuelve su cuadrícula a su mazo.
- **Con 2 jugadores**: tras la reposición del último jugador, descarta las cartas del mercado del extremo izquierdo y
  del extremo derecho, y repón y ordena de nuevo.
- Si nadie ha llegado a 30 de fama, pasa la carta de jugador inicial en sentido horario y empieza una nueva ronda. Si
  no, pasa al último Flip.
