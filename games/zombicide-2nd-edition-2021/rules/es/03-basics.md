# Lo básico

## Zonas

- Un **Actor** es un Superviviente o un Zombi.
- Una **Zona de edificio** es una habitación delimitada por muros; un edificio puede abarcar varias habitaciones y
  tableros.
- Una **Zona de calle** está delimitada por marcas lineales, muros y el borde del tablero, y puede ocupar varios
  tableros.

## Línea de visión

- En la calle, los Actores ven en línea recta paralela a los bordes del tablero (nunca en diagonal), hasta un muro o el
  borde del tablero.
- En un edificio, un Actor solo ve las Zonas que comparten una abertura con su habitación, a 1 Zona como máximo.
- Desde un edificio, un Superviviente ve cuantas Zonas de calle haya en línea recta; desde la calle, la vista solo
  entra 1 Zona en un edificio.
- Las **puertas cerradas** bloquean la Línea de visión.

## Movimiento

Los Actores van a una Zona que comparte un lado con la suya (las esquinas no cuentan). Pasar de un edificio a la calle,
o de una habitación a otra, exige una abertura, como una puerta abierta. Una puerta cerrada hay que abrirla primero.

## Cartas de Equipo

- Las armas **cuerpo a cuerpo** tienen Alcance 0 y se usan con Acciones cuerpo a cuerpo. Las armas **a distancia**
  tienen un Alcance como 0-1 o 1-3 y se usan con Acciones a distancia (incluso a Alcance 0).
- Las armas a distancia nunca se quedan sin munición. Su símbolo de **Balas** o **Cartuchos** indica qué carta
  *Montones de…* les da repeticiones.
- Un símbolo de **Puerta** indica que el Equipo abre puertas. Un símbolo de ruido junto al de Combate o de Puerta indica
  que ese uso hace Ruido.
- Valores de Combate: **Alcance** (Zonas mín.–máx.), **Dados** que se tiran, **Precisión** (cada dado igual o
  superior impacta), **Daño** por impacto (los impactos no se suman sobre un objetivo) y **Doble**: dos armas Dobles
  idénticas en ambas Manos disparan juntas con una Acción, contra la misma Zona.

## Ruido

- Cada ataque o puerta abierta con Equipo ruidoso añade **una** ficha de Ruido en la Zona del Superviviente, sin
  importar cuántos dados o armas se usen. La ficha se queda en esa Zona.
- **Cada miniatura de Superviviente cuenta también como 1 Ruido.**
- Todas las fichas de Ruido se retiran en la Fase Final.

## Adrenalina y niveles de Peligro

Cada Zombi eliminado da 1 punto de Adrenalina (PA), 5 una Abominación; los Objetivos y algunos objetos dan más. La
barra de Peligro tiene cuatro niveles, cada uno desbloquea una Habilidad (se acumulan):

| Nivel | PA | Ganancia |
| --- | --- | --- |
| Azul | 0 | Habilidad inicial |
| Amarillo | 7 | Una 4.ª Acción |
| Naranja | 19 | Una Habilidad entre 2 |
| Rojo | 43 | Una Habilidad entre 3 |

La contrapartida: las cartas de Zombi se leen en el **nivel de Peligro más alto de cualquier Superviviente**; los
Supervivientes más fuertes atraen hordas mayores.

## Inventario

Un Superviviente lleva hasta 5 cartas de Equipo: **2 casillas de Mano** y **3 casillas de Mochila**. Solo se pueden
usar las cartas en la Mano, salvo que una carta diga que funciona en la Mochila (como *Montones de balas*). Las cartas
se pueden descartar en cualquier momento, gratis, incluso en el turno de otro jugador.
