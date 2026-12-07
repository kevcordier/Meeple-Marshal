# Personajes y tablero

## Carta de perfil

Cada personaje tiene:

- un **límite de inventario**, el número de objetos que puede llevar;
- una **tirada de esquiva**, el número de dados azules para evitar un ataque;
- un **dominio de armas**: solo las armas representadas sirven para atacar (cualquier arma se puede llevar);
- una regla especial. Leon, por ejemplo, puede usar un objeto una vez por activación en la casilla de un enemigo sin
  tirada de esquiva.

## Medidor de salud

El marcador empieza en **Bien**. El daño lo baja hacia **Peligro** y la curación lo sube. Más allá de Peligro, el
personaje queda **inconsciente**: la miniatura se tumba, su activación termina al instante y se salta hasta que lo
reanimen. Enemigos y jefes ignoran a los personajes inconscientes, que siguen ocupando espacio en su casilla.

Un personaje en la misma casilla o en una adyacente puede reanimarlo con un **Spray de primeros auxilios**: la miniatura
se levanta con el marcador en **Precaución**. Si no queda ningún spray en los inventarios ni en los mazos de objetos, el
personaje muere y el escenario se pierde.

Una acción de Registrar en su casilla permite tomar los objetos de un personaje inconsciente o muerto.

## Inventario

Los objetos van bajo el medidor de salud. Una carta puede descartarse gratis durante tu activación, sin resolverla.

- Tipos de objeto: **armas**, **munición**, **objetos de escenario**, **objetos de curación** y **objetos de campaña**.
- **Hierbas**: se pueden descartar varias en una acción y, mientras un personaje lleve una Hierba verde, las hierbas
  adicionales no cuentan para su límite de inventario.

## Armas

- **Dial de munición**: ajústalo a la capacidad de la carta al tomar el arma por primera vez. Conserva su valor si el
  arma se intercambia o se guarda. A 0, el arma no puede atacar.
- **Alcance**: en casillas; **LOS** significa cualquier objetivo a la vista.
- **Dados y efectos**: el color y número de dados, y lo que hace un impacto (empujar, daño).
- Iconos: **fuego rápido** (1 punto de munición más por un dado azul, 2 por uno rojo), daño de **fuego**,
  **explosión** (los resultados pueden repartirse entre varios enemigos de la casilla, un resultado por miniatura),
  **voluminosa** (2 huecos de inventario), **universal** (cualquier personaje puede usarla).
- Las **armas personalizadas** mejoran un arma normal: conserva el mismo dial de munición, sin recargarlo.

## Losetas y casillas

Las losetas se dividen en casillas. Sus bordes son muros: solo se pasa de una loseta a otra por una **puerta abierta**.

Una casilla admite como máximo cuatro miniaturas estándar, o una grande y dos estándar, o dos grandes, o una enorme. Una
miniatura no puede entrar ni ser empujada a una casilla llena.

- **Alcance 0** significa la misma casilla; alcance 2 llega a dos casillas de distancia.
- **Línea de visión**: una línea recta entre los centros de las casillas que no cruza muro, esquina ni puerta cerrada.
  Atacar, usar un objeto sobre alguien o intercambiar la requiere.

## Escenografía

- Las **puertas** empiezan cerradas; algunas están **cerradas con llave** (carta de cerradura debajo) y exigen el objeto
  indicado. Una vez abierta, pasa a ser una puerta normal. Los enemigos nunca abren puertas.
- Las **escaleras** van por parejas: una acción lleva a un personaje de una a la otra. Los enemigos no pueden usarlas.
- Los **muros** (bordes de loseta o fichas) bloquean el movimiento, los empujones y la línea de visión. Un enemigo
  bloqueado rodea el obstáculo de la forma que más lo acerque.
- **Baúl**: desde su casilla o una adyacente, a la vista, una acción guarda cualquier número de objetos, y Registrar
  saca cualquier número. Cuenta como peana grande.
- **Máquina de escribir**: ver las reglas avanzadas. Cuenta como peana estándar.
- **Cadáveres**: un personaje que termina una acción en la casilla de un cadáver tira el dado de encuentro; con un
  biopeligro, cada cadáver de esa casilla se convierte en un Zombi.

## Explorar losetas

Todas las losetas empiezan sin explorar. Un personaje colocado en una loseta sin explorar tira el **dado de encuentro**
y aplica el resultado de la tabla del escenario para el color de la loseta; después, la loseta queda explorada.

- **Verde**: segura o encuentros fijos, sin tirada.
- **Amarilla**: tranquila, rara vez más de uno o dos enemigos.
- **Ámbar**: peligro, varios enemigos o uno más duro.
- **Roja**: muy peligrosa.

Los enemigos que aparecen se colocan en las casillas de biopeligro de la loseta, la más cercana al personaje primero,
repartidos lo más equitativamente posible, y nunca en la casilla de un personaje salvo que sea la única casilla de
biopeligro de la loseta.
