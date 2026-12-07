# Fin de una ronda

Una vez jugado el último turno de la ronda, resuelve cada lugar por turnos:

1. **Efectos de fin de ronda**: aplica los efectos de reloj de arena de las cartas de ese lugar, de la más alta a la
   más baja.
2. **Recompensas**: paga las recompensas del lugar por rango, siendo la carta más alta la 1.ª, a los dueños de las
   cartas.
3. **Descarte**: se descarta toda carta que haya obtenido una recompensa. Las cartas que no hayan obtenido nada se
   quedan en su sitio para la siguiente ronda.

Después, todos los jugadores roban hasta tener de nuevo 6 cartas y comienza la siguiente ronda.

## Efectos de los lugares

Algunos lugares tienen su propio efecto en lugar de, o además de, simples recompensas de monedas, por ejemplo:

- gana 1 moneda por cada carta de este lugar;
- roba 1 moneda a cada otro jugador;
- gana monedas iguales a la mitad del valor de tu carta, redondeando hacia arriba.

## Recompensas invertidas

Si hay al menos un Traidor en un lugar, sus recompensas se pagan de la carta más baja hacia arriba (la más baja es
la 1.ª).
