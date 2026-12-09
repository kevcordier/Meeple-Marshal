# Módulo Leyendas

Las Leyendas son pilotos automatizados controlados por un mazo compartido. Hacen posible el juego en solitario y
llenan la parrilla con menos de 4 jugadores (se aconsejan al menos 2 Leyendas).

## Cómo se mueven las Leyendas

Cuando la primera Leyenda va a moverse en el paso 3, revela la carta de Leyendas superior: la usan todas las Leyendas
en esta ronda. Baraja de nuevo el mazo completo cuando se agote. Para cada Leyenda, la carta muestra un casco con una
**Velocidad máxima** y un valor de **diamante** (de 0 a 3). Lo que hace la Leyenda depende de la Línea de Leyendas
situada entre dos curvas:

- **Pasada la Línea de Leyendas (saliendo de una curva)**: avanza el Límite de velocidad de la siguiente curva más su
  valor de diamante. Nunca cruza dos Líneas de curva en un mismo movimiento: se detendría en la primera casilla libre
  antes de la segunda.
- **Antes de la Línea de Leyendas (acercándose a una curva)**: avanza su Velocidad máxima si eso no la lleva más allá
  de la siguiente Línea de curva. Si no, se detiene en la casilla marcada con su número de diamante (0 a 3) justo
  antes de esa línea.

Las Leyendas nunca hacen Rebufo, nunca toman ni pagan Calor y nunca se Enfrían. Cuentan para decidir la Adrenalina,
sin obtener nada de ella.

## Leyendas Pro

Para Leyendas más duras, suma 1 o más a cada Velocidad máxima (los diseñadores suman 2).

## Expansión Heat Legends

La expansión sustituye el mazo base por tres mazos de 12 cartas de Leyenda (verde, amarillo, rojo) y añade 36 cartas
de Potenciador, 12 cartas de Rival y 21 cartas de Patrocinio. Se siguen aplicando todas las reglas base de las
Leyendas, incluidas las Leyendas agresivas.

- **Niveles**: 1 cualquier mazo sin Estrellas, 2 verde, 3 verde + amarillo, 4 amarillo, 5 amarillo + rojo, 6 rojo. En
  un Campeonato, empieza en el nivel 2 y sube un nivel por carrera.
- **Adrenalina**: una Leyenda que cumpla las condiciones avanza 1 casilla más tras su movimiento normal.
- **Módulo Estrella** (niveles 2 a 6): en cada ronda, revela una carta de Potenciador junto con la carta de Leyendas.
  Cada Leyenda cuyo casco muestre una Estrella usa la habilidad principal de Estrella de la carta, o su habilidad de
  repuesto (+1 casilla) si la principal no se aplica.
- **Módulo Rivales** (opcional): dos Leyendas son Rivales (consulta la preparación); en cada ronda también usan la
  habilidad de Rival de la carta de Potenciador. Una habilidad obtenida dos veces se aplica una sola vez.
- **Combinar habilidades**: resuélvelas en el orden que lleve al coche más lejos, con el Rebufo siempre al final.

### Habilidades

- **+1 casilla**: una casilla más tras el movimiento normal.
- **A fondo**: antes de la Línea de Leyendas, avanza 20 casillas en lugar de su Velocidad máxima (deteniéndose en la
  casilla 0 antes de la curva si cruzaría).
- **Estela**: hasta 3 casillas más por casillas vacías, terminando justo detrás de un coche.
- **Ajustar Límite de velocidad**: pasada la Línea de Leyendas, +2 a su movimiento.
- **Rebufo**: puede hacer Rebufo de 2 casillas según las reglas normales, usando cualquier impulso.
- **Temeraria**: pasada la Línea de Leyendas, puede cruzar una Línea de curva adicional en esta ronda.
- **Obstructora**: tras su movimiento, ocupa todos los puestos restantes de su casilla; un coche que se detenga justo
  detrás de ella no puede hacer Rebufo.
- **Ágil**: nunca se ve bloqueada; en una casilla llena espera en el arcén (más allá de la Línea de carrera si es la
  última casilla) y se mueve primero en la ronda siguiente.
