# Solitario: el Automa

Juegas con las reglas normales. El Automa sigue reglas simplificadas guiadas por un mazo de 19 cartas (en la pestaña
*Solo* de la aplicación): no tiene tablero de jugador, reclutas, edificios, mejoras ni objetivos, nunca produce, no paga
costes, ignora los túneles y las habilidades de facción y de meca, y su popularidad se queda en 10.

## Dificultad: el marcador de estrellas

| Carta | Casillas | Bloqueado en su península | Paso al plan II | Otras estrellas |
| --- | --- | --- | --- | --- |
| Autometta (fácil, pasa algunos turnos) | 24 | casillas 1–5 | casilla 11 | 16, 19, 21, 23, 24 |
| Automa (normal) | 22 | casillas 1–4 | casilla 10 | 15, 18, 20, 21, 22 |
| Automaszyna (difícil) | 19 | casillas 1–3 | casilla 10 | 13, 15, 17, 18, 19 |
| Ultimaszyna (muy difícil) | 18 | nunca | casilla 9 | 12, 14, 16, 17, 18 |

Mientras el cubo esté en una casilla con el símbolo de agua tachado, las unidades del Automa no cruzan ríos ni entran en
lagos. Después tratan los lagos como tierra y cruzan todos los ríos.

## Un turno del Automa

1. Roba una carta. Con la Autometta, si el plan activo muestra el símbolo de «pasar», el Automa no hace nada este turno.
2. Sigue el **plan activo** (Plan I al principio):
   - **Movimiento**: prueba las opciones de izquierda a derecha y haz solo la primera válida. Las opciones marcadas con
     una facción solo se aplican si el Automa la juega.
   - **Ganancias**: trabajadores y despliegues van a su base (desplegar = su personaje si sigue en el tablero, si no un
     meca); monedas, poder y cartas de combate boca abajo.
   - **Tu bonificación de recluta**: si has reclutado al recluta de esa bonificación permanente, la ganas.
3. **Marcador de estrellas**: avanza el cubo una casilla, salvo que la carta diga lo contrario. Llegar a una casilla de
   estrella da una estrella al Automa (junto al tablero). La **primera** le hace pasar al **Plan II** el resto de la
   partida: baraja todas las cartas (*Reiniciar* en la aplicación).

El Automa también coloca estrellas por sus 2 primeras victorias en combate y la primera vez que llega a lo alto del track
de poder.

## Cómo se mueve el Automa

El Automa puede llevar cualquier unidad junto a cualquier otra de sus unidades: el **entorno** de una unidad es su
territorio más los que alcanza en un paso; el entorno de su base son sus 2 territorios vecinos. Elige la unidad más cercana
a su base y, entre destinos iguales, el más cercano a la Fábrica, y luego el primero en orden de lectura (de arriba abajo,
de izquierda a derecha).

- **Mover un trabajador**: a un territorio libre (sin unidad enemiga ni otro trabajador del Automa) en el entorno del mayor
  número de unidades del Automa, fuera del entorno de tus unidades de combate.
- **Mover un meca / el personaje**: a un territorio libre lo más cerca posible de una de tus unidades de combate.
- **Encuentro o Fábrica**: el personaje va a una ficha de encuentro alcanzable, o a la Fábrica si no tiene carta de
  Fábrica. Toma la ficha (sin robar carta) o una carta de Fábrica al azar.
- **Atacar una unidad de combate (poder ≥ X)**: solo si su poder es al menos X; su unidad de combate más cercana a su base
  va a un territorio alcanzable con el menor número de tus unidades de combate.
- **Atacar un trabajador**: a un territorio alcanzable con tus trabajadores pero sin unidad de combate, primero el que
  tenga más recursos. Tus trabajadores vuelven a su base y los recursos se retiran.

## Combatir contra el Automa

Elige tu poder y tus cartas, luego roba una carta del Automa y lee solo su línea **Combate**: el poder que gasta depende de
su poder actual (limitado a lo que tiene) y añade ese número de cartas de combate al azar de su mano. Si pierde, su unidad
vuelve a su **tablero de facción**. Cuando le quitas un territorio, pon allí tantos recursos de ese terreno como indique la
línea **Recursos** de la última carta robada para un turno (ninguno en lago, aldea o Fábrica). Cuando gana, o entra donde
están tus trabajadores o tus recursos, los recursos de ese territorio se retiran.

## Puntuación

El Automa gana 4 $ por estrella (también las de junto al tablero) y 3 $ por territorio. Tú puntúas normalmente, pero con
un máximo de 6 recursos por territorio. Los recursos no deshacen empates.

## Ajustar el reto

Puedes hacerle pasar turnos como la Autometta en los marcadores más difíciles, darle 1–2 monedas o poder más o menos
cuando los gane, o girar una carta de combate cada vez que deba moverse o desplegar y anularlo con un 4 o un 5. La
Ultimaszyna ignora el agua desde el principio, hace **todos** los movimientos válidos de la línea, vuelve a su base tras
perder un combate y gana 1 moneda y 1 de poder más cuando los gana.

## Con las expansiones

- **Invasores de tierras lejanas**: las cartas 5, 8, 18 y 19 se sustituyen por nuevas versiones (la aplicación lo hace).
  Con Albion o Togawa, el Automa no entra en túneles mientras sus movimientos estén limitados. Tras un movimiento
  «encuentro o Fábrica», coloca una bandera (Albion) o una trampa armada al azar (Togawa, oculta para ti) en el territorio
  de su personaje; sin movimiento «encuentro o Fábrica» válido, un personaje Togawa va a rearmar la trampa desarmada más
  cercana a tus unidades. Sufre las penalizaciones de las trampas salvo la de popularidad; contra Togawa, prefiere los
  territorios con trampa armada en caso de empate.
- **Vientos de guerra y paz**: usa una carta de dirigible del Automa y su loseta agresiva; el Automa nunca usa las
  habilidades pasivas. Su dirigible se mueve tras cada movimiento de personaje que no sea un ataque, y sus unidades de
  combate prefieren los territorios cercanos a su dirigible. Si no tiene unidades terrestres en el tablero y tus unidades
  ocupan todos los territorios vecinos de su base, usa una línea especial de este reglamento.
- **El auge de Fenris**: consulta el capítulo de Fenris para las reglas del Automa de cada módulo.
