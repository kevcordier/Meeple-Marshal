# Hora de la cena

Aquí no hay decisiones: solo hay que seguir los pasos. Las casas salen a comer en orden creciente de número de casa.
Una casa sin demanda se queda en casa.

## ¿Qué restaurante?

Una cadena puede servir a una casa si tiene un restaurante conectado a la casa por carretera (empezando por cualquier
carretera junto a la casa o su jardín) **y** el stock para servir **todo** el pedido. No hay límite de alcance.

Entre esas cadenas, la casa elige la de menor **precio unitario + distancia**. La distancia es el número de bordes de
loseta cruzados por carretera hasta la entrada más cercana; un restaurante en la misma loseta cuenta 0. El número de
artículos pedidos no importa.

- Empate: gana la cadena con **más camareras**.
- Si persiste el empate: gana la cadena **antes en el orden del turno**.

## Precio unitario

Base **10 $**, −1 $ por gerente de precios, −3 $ por gerente de descuentos, +10 $ por gerente de lujos, −1 $ con el
hito *primero en bajar precios*. Ejemplo: 2 gerentes de precios y 1 gerente de descuentos → 5 $. Las bonificaciones
(hitos de marketing, CFO) nunca cambian el precio unitario.

## Cobro

La cadena elegida vende el pedido completo: las fichas de demanda y los productos se descartan.

- Cada artículo gana el precio unitario, más **5 $** si tienes el hito *primer … promocionado* correspondiente.
- Una casa con **jardín** paga el **doble del precio unitario**; la bonificación no se duplica. Ejemplo: una
  hamburguesa y 2 cervezas a una casa con jardín, con un precio de 20 $ y la bonificación de hamburguesa:
  hamburguesa 2×20+5 = 45 $, cervezas 2×40 = 80 $, total **125 $**.
- Si una cadena se queda sin productos, las casas siguientes eligen entre las demás.

Tras todas las casas: cada **camarera** gana **3 $** (5 $ con el hito de camarera). Después el **CFO** (o el hito
*primero en tener 100 $*) añade el **50 %** de todo lo que has ganado esta ronda, propinas incluidas, redondeado hacia
arriba.

## Quiebra del banco

Cuando el banco no puede pagar, **quiebra**:

- **Primera vez**: todos revelan su carta de reserva. Añade todo su dinero al banco. El número de huecos de CEO que
  aparece más veces pasa a ser el tamaño de todos los CEO a partir de la ronda siguiente (empates: el número mayor).
  Guarda la carta de reserva bajo tu CEO como recordatorio.
- **Segunda vez**: termina de pagar esta hora de la cena (anota pagarés en papel si hace falta). No hay día de pago: la
  partida ha terminado.
