# Valor de mercado propio (VALOR-001 y VALOR-002) · propuesta conjunta

**Estado:** estudio, versión 3. Nada está conectado a la app ni al árbitro. Decide Miguel. Incluye lo aceptado de
[ECONOMIA.md](https://github.com/Miwue11/Mister-Juego/blob/chatgpt/valor-001/docs/valor-propio/ECONOMIA.md) (ChatGPT).

**Requisitos de Miguel (30-dic-2026):**
1. Ningún jugador pasa de 26 M.
2. En los parones el precio sigue moviéndose según los últimos partidos.
3. El precio se rige por MPR, puntúe como puntúe cada liga.
4. Al acabar la 26/27, ningún dato depende de Mister.

## 1. La fórmula (`modelo.mjs`)
1. **Presencia** `a`: media con olvido de «jugó / no jugó» (mitad de peso a los 3 partidos). Una baja confirmada no cuenta.
2. **Calidad** `q`: media con olvido de sus puntos MPR cuando juega (mitad a los 30 partidos).
3. **Puntos esperados**: `E = a · q`. El precio de partida da el primer `a` y `q`, y se va olvidando.
4. **Parón**: pasados 4 días sin jugar, `E` se acerca a la media de sus últimos 5 partidos. Peso `0,8 · (1 − 2^(−días/14))`; vuelve a 0 al jugar.
5. **Precio objetivo**: `V* = 0,16 + 25,84 · (1 − exp(−((E − 1,56)/s)²))`. Crece cada vez más deprisa y se frena cerca de 26 M.
   `s` (4,14 de partida) se busca cada día para que la suma de todos los precios sea fija.
6. **Precio de mañana**: se acerca al objetivo con un tope de ±5 % exacto.
7. **En cada liga**: ajuste de ±20 % según la segunda puja, encogido cerca del techo: `V*·(1 + u·(1 − V*/26))` si sube.
8. **Premios**: bajan cuando sobra dinero; un fondo con lo ya retirado los sube hasta la mitad mientras dure.

## 2. Prueba (J1-J17)
El MPR de las 17 jornadas se ha recalculado con datos de ESPN: 170 partidos, 5.356 actuaciones, 20 jugadores sin pareja. Coincide en las 612
comparables ya guardadas (J16 y J17). No se ha guardado en la app.

Correlación de rangos entre el precio en J10-J14 y los puntos de los 4 partidos siguientes:

| Precio | Predice puntos MPR | Predice puntos de Mister | Precio máximo |
|---|---|---|---|
| Mister | 0,595 | 0,613 | 25,5 M |
| Propio, versión 3 con MPR | 0,611 | 0,592 | 25,6 M |

Las diferencias son del tamaño que en las versiones anteriores cabía en el margen de error; para esta versión no se ha calculado el intervalo.
Son fechas ya vistas al diseñar: la validación limpia es la segunda vuelta.

- **Techo:** la curva con techo ajusta mejor que la anterior (error 2,778 frente a 2,831, con puntos de Mister).
- **Parones:** cambio diario mediano el último día de cada parón, para jugadores de más de 1 M:

| Parón | Mister | Sin inercia | Con inercia |
|---|---|---|---|
| Septiembre-octubre | 1,2 % | 0,1 % | 1,4 % |
| Noviembre | 1,5 % | 0,3 % | 1,5 % |
| Navidad (hasta hoy) | 1,2 % | 0,3 % | 1,4 % |

- **Bajas:** con las fechas de lesión que publica FutbolFantasy (solo lesionados actuales), Lamine Yamal queda en 23,7 M en vez de 10,0 M (Mister: 25,1 M).

## 3. Economía simulada
Ligas inventadas de 8 mánagers, sin deuda ni salarios, 12 jornadas, 16 repeticiones, con la curva de la versión 1. Los compradores son un supuesto.
Saldo inicial por mánager tras el reparto: 13 M. Entre paréntesis, el premio medio por jornada y mánager.

| Premios | Muy ahorradores: saldo en J12 | Nadie compra: saldo en J12 |
|---|---|---|
| Fijos, como hoy | 24 M (5,6 M) | 78 M (5,4 M) |
| Regla de ChatGPT sin fondo | 12 M (2,4 M) | 18 M (0,5 M) |
| Con mínimo de la mitad | 15 M (3,1 M) | 48 M (3,0 M) |
| **Con fondo (elegida)** | 13 M (2,8 M) | 18 M (0,5 M) |

## 4. Datos sin Mister

| Dato | Fuente comprobada | Resultado |
|---|---|---|
| Partidos, onces, minutos, goles y tarjetas | ESPN | 170 de 170 partidos |
| Plantillas y dorsales | ESPN | 20 equipos, 666 jugadores; cubre 242 de los 245 de más de 1 M |
| Puesto fantasy | FutbolFantasy | 244 de los 245 de más de 1 M |
| Lesiones, con fecha de inicio | FutbolFantasy | 85 lesionados; ESPN no da ninguno |
| Sanciones, calendario y fotos | FutbolFantasy | Páginas públicas; falta escribir la lectura |
| Notas de Marca, AS, MD y SofaScore | FutbolFantasy | Ya se leen de ahí |

- Las condiciones de ESPN prohíben la extracción automática. Es el riesgo principal y no hay una fuente gratis equivalente comprobada.
- Hay que pasar los identificadores de Mister a propios, con una tabla de equivalencias mientras los dos funcionen.

## 5. Calendario propuesto
1. **Segunda vuelta 26/27:** ensayo en paralelo, sin que cuente. Leer todo de las dos fuentes y comparar.
2. **Junio de 2027** (la J38 es el 30 de mayo): parar Mister, cerrar los datos propios y migrar identificadores.
3. **27/28:** precio de salida con el MPR de toda la 26/27, mezclado al 50 % con la media del puesto. Los recién ascendidos y los fichajes de otras
   ligas necesitan MPR de su liga anterior o, si no hay, la media del puesto.

## 6. Límites conocidos
- El MPR del portero solo cubre el 35 % de su nota: los porteros valen menos que en Mister (3,3 M de media frente a 4,2 M).
- La mezcla «pocos puntos pero siempre titular» vale más aquí que en Mister.
- Sin historial de bajas pasadas, su efecto solo está comprobado con los lesionados de hoy.
- Los goles y tarjetas de los puntos MPR salen hoy de los eventos de Mister; hay que tomarlos de ESPN.

## 7. Reparto de archivos
- Claude: `PROPUESTA.md`, `modelo.mjs`, `modelo.test.mjs` y las pruebas con datos reales (los datos no se suben).
- ChatGPT: `ECONOMIA.md` y `SIN-MISTER.md`.
