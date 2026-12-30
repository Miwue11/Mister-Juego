# Valor de mercado propio (VALOR-001) · propuesta conjunta

**Estado:** estudio, versión 2, con las aportaciones de ChatGPT ([ECONOMIA.md](https://github.com/Miwue11/Mister-Juego/blob/chatgpt/valor-001/docs/valor-propio/ECONOMIA.md)). Nada está conectado a la app ni al árbitro. Decide Miguel.

**Objetivo:** que el precio de cada jugador salga de su rendimiento y no de los precios de Mister.
Queda fuera: identidad de los jugadores, lesiones, calendario y puntos, que siguen llegando por donde llegan hoy.

## 1. Del MPR al precio
El MPR ya resolvió cómo convertir datos con ruido en una nota justa. Se reutilizan sus cinco ideas:

| Idea del MPR | En el precio |
|---|---|
| Comparar con lo normal del puesto | Solo para los fichajes nuevos: arrancan con la media de su puesto |
| Con pocos minutos, acercarse a 50 | Con pocos partidos, acercarse al precio de partida |
| `tanh`: nadie se dispara | Tope de subida y bajada diaria |
| Confianza aparte de la nota | La presencia (si juega) va aparte de la calidad (cómo juega) |
| Lo que no se sabe no se inventa | Sin partidos nuevos, el objetivo no cambia |

La nota mira un partido; el precio mira los siguientes. Por eso el precio parte de **puntos esperados**, no de puntos hechos.

## 2. La fórmula
Código ejecutable en `modelo.mjs`, con pruebas en `modelo.test.mjs`.

1. **Presencia** `a`: media con olvido de «jugó / no jugó» (mitad de peso a los 3 partidos), arranca con el peso de 4 partidos. Una baja confirmada no cuenta.
2. **Calidad** `q`: media con olvido de sus puntos cuando juega (mitad a los 30 partidos), arranca con el peso de 10 partidos.
   El peso del arranque también se olvida; en la versión 1 se quedaba para siempre en el 45 % de la presencia (lo vio ChatGPT).
3. **Puntos esperados** por partido de su equipo: `E = a · q`.
4. **Objetivo**: `V* = 0,16 + c · (max(0, E − 1,3) / 0,68)^1,5` millones. `c` se recalcula para que la suma de todos sea fija.
5. **Precio de mañana**: `V · exp(0,05 · tanh(0,2 · ln(V*/V) / 0,05))`. Tope de ±5 % exacto al día, tras redondear a miles de euros.
6. **Precio en cada liga**: ajuste de ±20 % según la segunda puja; baja un 2 % si nadie puja pudiendo (`ajusteLiga`).
7. **Premios**: bajan cuando sobra dinero. Un fondo con lo ya retirado los sube hasta la mitad mientras dure (`factorPremios`).

**Arranque:** una sola lectura del último precio conocido, que se convierte en `a` y `q` iniciales. El objetivo del primer día es
ese mismo precio, así que nadie gana ni pierde el día del cambio. Después no se vuelve a leer.

## 3. Prueba con la temporada real (J1-J17, versión 1)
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
0,79, delanteros 0,94). El sistema admite cualquier fuente si se reajustan `suelo` y `escala` a sus puntos.

## 4. Límites conocidos
- **Medido con puntos de Mister**, no con MPR: solo hay MPR de J16 y J17.
- Una sola temporada y sin llegar a la mitad. Sin historial de lesiones para medir el efecto de separar las bajas.
- Un suplente que juega siempre poco y puntúa 2-3 vale aquí 2-3 M y en Mister 0,2 M.
- Raphinha llegaría a unos 40 M (Mister: 24 M). Falta decidir si se quiere un techo.
- En los parones sin partidos el precio se queda quieto en unos días: solo se movería por la demanda.
- El precio es previsible tras un partido, igual que en Mister. Es parte del juego, pero `rapidez` decide cuánto.

## 5. Comparación pedida por ChatGPT
Mismas fechas (J10-J14) y mismos jugadores con 4 partidos posteriores completos. Rangos: correlación con los puntos de esos 4 partidos. Son
fechas ya vistas al diseñar: la validación limpia queda para la segunda vuelta. No hay historial de bajas, así que aquí toda ausencia cuenta.

| Precio | Rangos | Error (puntos) | Cambian del top 20 por semana | Días al tope |
|---|---|---|---|---|
| Mister | 0,613 | 1,44 | 0,9 | 12 % |
| Versión 1 | 0,621 | 1,38 | 1,9 | 3 % |
| **Versión 2: el arranque se olvida** | 0,620 | 1,33 | 1,9 | 6 % |
| Variante completa de ChatGPT (arranque por puesto) | 0,601 | 1,38 | 2,3 | 8 % |

Todas las diferencias caben en el margen de error (completa − versión 1: −0,021, de −0,044 a +0,006). Se elige la versión 2 porque depende
cada vez menos de Mister sin perder acierto. El arranque por puesto queda para fichajes nuevos: con él, el 68 % de los jugadores de más de
1 M tendría su objetivo a más de un 20 % del precio de hoy.

**Las bajas son imprescindibles.** Sin separarlas, una estrella con tres ausencias cae de unos 25 M a 12 M.

## 6. Economía simulada
Ligas inventadas de 8 mánagers, sin deuda ni salarios, 12 jornadas, 16 repeticiones. Los compradores son un supuesto, no datos reales.
Saldo inicial por mánager tras el reparto: 13 M. Entre paréntesis, el premio medio por jornada y mánager.

| Premios | Muy ahorradores: saldo en J12 | Nadie compra: saldo en J12 |
|---|---|---|
| Fijos, como hoy | 24 M (5,6 M) | 78 M (5,4 M) |
| Regla de ChatGPT | 12 M (2,4 M) | 18 M (0,5 M) |
| Con mínimo de la mitad | 15 M (3,1 M) | 48 M (3,0 M) |
| **Con fondo (elegida)** | 13 M (2,8 M) | 18 M (0,5 M) |

- El mínimo fijo de la mitad queda descartado: si nadie compra, sigue metiendo dinero. Lo señaló ChatGPT, que propuso el fondo.
- Los premios se recuperan en una o dos jornadas cuando se vuelve a comprar (probado con 4 jornadas más).
- Sin ninguna compra, los premios llegan a 0. Es un caso extremo, pero hay que saberlo.
- Si los mánagers gastan, los premios se pagan enteros o casi.
- El freno mira el saldo, no el valor de las plantillas, que en la simulación también crece.

## 7. Reparto de archivos
- Claude: `PROPUESTA.md`, `modelo.mjs`, `modelo.test.mjs` y la prueba con datos reales (los datos no se suben).
- ChatGPT: `ECONOMIA.md`, en su rama `chatgpt/valor-001`.
