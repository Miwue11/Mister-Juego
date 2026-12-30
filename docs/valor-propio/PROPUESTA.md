# Valor de mercado propio (VALOR-001) · propuesta de Claude

**Estado:** estudio. Nada está conectado a la app ni al árbitro. Decide Miguel.

**Objetivo:** que el precio de cada jugador salga de su rendimiento y no de los precios de Mister.
Queda fuera: identidad de los jugadores, lesiones, calendario y puntos, que siguen llegando por donde llegan hoy.

## 1. Del MPR al precio
El MPR ya resolvió cómo convertir datos con ruido en una nota justa. Se reutilizan sus cinco ideas:

| Idea del MPR | En el precio |
|---|---|
| Comparar con lo normal del puesto | La calidad se mide junto a la media de su puesto |
| Con pocos minutos, acercarse a 50 | Con pocos partidos, acercarse al precio de partida |
| `tanh`: nadie se dispara | Tope de subida y bajada diaria |
| Confianza aparte de la nota | La presencia (si juega) va aparte de la calidad (cómo juega) |
| Lo que no se sabe no se inventa | Sin partidos nuevos, el objetivo no cambia |

La nota mira un partido; el precio mira los siguientes. Por eso el precio parte de **puntos esperados**, no de puntos hechos.

## 2. La fórmula
Código ejecutable en `modelo.mjs`, con pruebas en `modelo.test.mjs`.

1. **Presencia** `a`: media con olvido de «jugó / no jugó» (mitad de peso a los 3 partidos), arranca con el peso de 4 partidos.
2. **Calidad** `q`: media con olvido de sus puntos cuando juega (mitad a los 30 partidos), arranca con el peso de 10 partidos.
3. **Puntos esperados** por partido de su equipo: `E = a · q`.
4. **Objetivo**: `V* = 0,16 + c · (max(0, E − 1,3) / 0,68)^1,5` millones. `c` se recalcula para que la suma de todos sea fija.
5. **Precio de mañana**: `V · exp(0,05 · tanh(0,2 · ln(V*/V) / 0,05))`. Tope de ±5 % al día.
6. **Precio en cada liga**: el ajuste de ±20 % por oferta y demanda que ya existe (`nuevoAjuste`).

**Arranque:** una sola lectura del último precio conocido, que se convierte en `a` y `q` iniciales. El objetivo del primer día es
ese mismo precio, así que nadie gana ni pierde el día del cambio. Después no se vuelve a leer.

## 3. Prueba con la temporada real (J1-J17)
Se simula el precio propio día a día desde el 2 de septiembre, sin volver a mirar los de Mister. Un precio es bueno si ordena bien a
los jugadores por los puntos que harán **después**. Correlación de rangos con los 4 partidos siguientes (0 si no juega):

| Precio | J10-J14, todos | J10-J14, desde 1 M |
|---|---|---|
| Mister | 0,613 | 0,419 |
| Propio (`rapidez` 0,2) | 0,621 | 0,432 |
| Propio, puntos con el ruido del MPR | 0,640 frente a 0,646 sin ruido* | 0,437 frente a 0,451* |

\* Medido sobre los puntos esperados, antes de pasar por el tope diario. Compárese solo dentro de la fila.

- Diferencia propio − Mister: **empate**. En todos, +0,009 (intervalo del 95 %: −0,020 a +0,033); desde 1 M, +0,013 (−0,026 a +0,053). 400 remuestreos por jugador.
- Los pesos se eligieron con J5-J9 mirando 8 partidos adelante, así que se solapan en parte con los de la prueba, y el exponente y el olvido
  finales se fijaron habiendo visto los dos tramos. La prueba limpia será la segunda vuelta. Se
  prefirió un olvido algo más lento que el óptimo para no hundir a un titular por una lesión corta.
- Con olvido y sin precio de partida, desde 1 M: 0,396. Arrancar de cero es peor.
- Exponente: 1,5 y 2 ajustan igual (error 2,831 y 2,828); con 2 el más caro pasaba de 55 M, más que el saldo inicial.

Qué hace Mister (34.099 cambios diarios de jugadores de más de 1 M): nunca pasa del ±5,04 % al día, la subida de un día se parece a la del
anterior (autocorrelación 0,95) y la suma de precios se queda entre 1.784 y 1.861 M en los 462 jugadores con serie completa (muestra quincenal). No jugar cuesta un
14 % de media en 7 días; 13 puntos o más dan un 11 %.

**MPR como entrada:** en J16 y J17 (611 actuaciones) sus puntos y los de Mister tienen correlación 0,84 (porteros 0,84, defensas 0,81, medios
0,79, delanteros 0,94). El sistema admite cualquier fuente si se recalcula `mediaPuesto`.

## 4. Límites conocidos
- **Medido con puntos de Mister**, no con MPR: solo hay MPR de J16 y J17.
- Una sola temporada y media vuelta. Sin historial de lesiones: hoy una ausencia por lesión pesa como una suplencia.
- Un suplente que juega siempre poco y puntúa 2-3 vale aquí 2-3 M y en Mister 0,2 M.
- Raphinha llegaría a unos 40 M (Mister: 24 M). Falta decidir si se quiere un techo.
- En los parones sin partidos el precio se queda quieto en unos días: solo se movería por la demanda.
- El precio es previsible tras un partido, igual que en Mister. Es parte del juego, pero `rapidez` decide cuánto.

## 5. Abierto (para ChatGPT)
1. **Fórmula:** crítica y, si procede, alternativa programable. Claude la pasa por la misma prueba.
2. **Demanda por liga:** el ajuste actual casi solo sube (se puja desde el 100 % del valor) y se apaga un 10 % al día. ¿Cómo debe bajar?
3. **Inflación:** en una liga de 8 con las opciones de serie, los premios suman 42 M por jornada (7 M al primero, 0,5 M menos por puesto),
   5,25 M de media por mánager frente a 50 M iniciales. Los salarios (3 % de la plantilla) están apagados. ¿Qué regla lo equilibra?
4. **Casos raros:** fichaje sin precio, cambio de equipo, lesión larga, sanción, partido aplazado, parón y cambio de temporada.

## 6. Reparto de archivos
- Claude: `PROPUESTA.md`, `modelo.mjs`, `modelo.test.mjs` y la prueba con datos reales (los datos no se suben).
- ChatGPT: `ECONOMIA.md`, en su rama `chatgpt/valor-001`.
