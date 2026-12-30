# Valor de mercado propio (VALOR-001 y VALOR-002) · propuesta conjunta

**Estado:** estudio, versión 4. Nada está conectado a la app ni al árbitro. Decide Miguel. Incluye lo aceptado de
[ECONOMIA.md](https://github.com/Miwue11/Mister-Juego/blob/chatgpt/valor-001/docs/valor-propio/ECONOMIA.md) y
[SIN-MISTER.md](https://github.com/Miwue11/Mister-Juego/blob/chatgpt/valor-002/docs/valor-propio/SIN-MISTER.md) (ChatGPT).

**Requisitos de Miguel (30-dic-2026):**
1. Ningún jugador pasa de 26 M.
2. En los parones el precio sigue moviéndose según los últimos partidos.
3. El precio se rige por MPR, puntúe como puntúe cada liga.
4. Al acabar la 26/27, ningún dato depende de Mister.
5. Las pujas siguen libres: el techo es solo del valor.
6. Los porteros titulares con buena media valen de media entre 10 y 14 M.
7. Sin proveedores de pago: es para él y sus amigos (de 3 a 5 ligas).

## 1. La fórmula (`modelo.mjs`)
1. **Presencia** `a`: media con olvido de «jugó / no jugó» (mitad de peso a los 3 partidos). Una baja confirmada no cuenta.
2. **Calidad** `q`: media con olvido de sus puntos MPR cuando juega (mitad a los 30 partidos).
3. **Puntos esperados**: `E = a · q`, y un 25 % más si es portero, porque el MPR ve menos trabajo suyo. El precio de partida da el primer `a` y `q`, y se va olvidando.
4. **Parón**: pasados 4 días sin jugar, `E` se acerca a la media de sus últimos 5 partidos. Peso `0,8 · (1 − 2^(−días/14))`; vuelve a 0 al jugar.
5. **Precio objetivo**: `V* = 0,16 + 25,84 · (1 − exp(−(máx(0, E − 1,56)/s)²))`. Crece cada vez más deprisa y se frena cerca de 26 M.
   `s` (4,14 de partida) se busca cada día para que la suma de los objetivos sea fija; si no se puede, avisa. El ajuste de cada liga no entra en esa suma.
6. **Precio de mañana**: recorre un 10 % de la distancia al objetivo, con un tope de ±5 % exacto. El día de apertura entra ya bajo el techo.
7. **En cada liga**: ajuste de ±20 % según la segunda puja, encogido cerca del techo: `V*·(1 + u·(1 − V*/26))` si sube.
8. **Premios**: bajan cuando sobra dinero; un fondo con lo ya retirado los sube hasta la mitad mientras dure.

## 2. Prueba (J1-J17)
El MPR de las 17 jornadas se ha recalculado con datos de ESPN: 170 partidos, 5.356 actuaciones, 20 jugadores sin pareja. Coincide en las 612
comparables ya guardadas (J16 y J17). No se ha guardado en la app.

Correlación de rangos entre el precio en J10-J14 y los puntos de los 4 partidos siguientes:

| Precio | Predice puntos MPR | Predice puntos de Mister | Precio máximo |
|---|---|---|---|
| Mister | 0,589 | 0,613 | 25,5 M |
| Propio, versión 4 | 0,604 | 0,578 | 25,2 M |

No se ha calculado el margen de error de esta versión. Son fechas ya vistas al diseñar: la validación limpia es la segunda vuelta.

- **Porteros** (los 10 titulares con mejor media MPR): 11,0 M de media hoy; nueve entre 10,4 y 12,8 M y uno, recién asentado, en 4,1 M.
  En J12 y J14 la media era 13,3 y 12,7 M, con alguno suelto hasta 15,8 M. Todos los porteros: 4,5 M de media (Mister: 4,2 M).
- **Seguir la tendencia** (pregunta de ChatGPT): el 10 % que más sube en 3 días gana en los 7 siguientes un 26 % más que otros de su puesto y
  precio (intervalo 23-28). Con Mister pasa lo mismo: 24 % (22-26). Con la velocidad anterior era un 29 %; por eso baja del 20 al 10 % diario.
  Son 15 fechas, sin contar pujas ni cierres.
- **Techo:** la curva con techo ajusta mejor que la anterior (error 2,778 frente a 2,831, con puntos de Mister).
- **Parones:** cambio diario mediano el último día de cada parón, para jugadores de más de 1 M («sin inercia» es de la versión 3):

| Parón | Mister | Sin inercia | Con inercia |
|---|---|---|---|
| Septiembre-octubre | 1,2 % | 0,1 % | 1,4 % |
| Noviembre | 1,5 % | 0,3 % | 1,3 % |
| Navidad (hasta hoy) | 1,2 % | 0,3 % | 1,1 % |

- **Vuelta del parón:** apagar la inercia poco a poco en tres partidos (idea de ChatGPT) no mejora la predicción (0,601 frente a 0,603) y no hay
  rebote que corregir: tras el parón los precios siguen en la misma dirección, con y sin apagado. Se deja como estaba.
- **Bajas:** con las fechas de lesión que publica FutbolFantasy (solo lesionados actuales), Lamine Yamal queda en 23,6 M (Mister: 25,1 M; sin separarlas, 10,0 M en la versión 3).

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

- Miguel descarta proveedores de pago: se sigue con ESPN y FutbolFantasy. Las condiciones de ESPN prohíben la extracción automática y el aviso
  legal de FutbolFantasy (§4) no cede derechos de explotación. Pueden cortar el acceso, así que hay que guardar lo leído y mostrar «pendiente» si falla.
- Hay que pasar los identificadores de Mister a propios, con una tabla de equivalencias mientras los dos funcionen.

## 5. Calendario propuesto
1. **Segunda vuelta 26/27:** ensayo en paralelo, sin que cuente. Leer todo de las dos fuentes y comparar.
2. **Junio de 2027** (la J38 es el 30 de mayo): parar Mister, cerrar los datos propios y migrar identificadores.
3. **27/28:** precio de salida con el método de SIN-MISTER.md §1: la media propia pesa más cuantos más partidos tenga, y el resto lo pone la
   media del puesto. Para ascendidos y fichajes de otras ligas, la media del puesto si no hay datos comparables.

## 6. Límites conocidos
- El 25 % de los porteros es un ajuste hecho a mano para cumplir el requisito 6, no una medida de su trabajo: no mejora la predicción.
- La mezcla «pocos puntos pero siempre titular» vale más aquí que en Mister.
- Sin historial de bajas pasadas, su efecto solo está comprobado con los lesionados de hoy.
- Los goles y tarjetas de los puntos MPR salen hoy de los eventos de Mister; hay que tomarlos de ESPN.

## 7. Reparto de archivos
- Claude: `PROPUESTA.md`, `modelo.mjs`, `modelo.test.mjs` y las pruebas con datos reales (los datos no se suben).
- ChatGPT: `ECONOMIA.md` y `SIN-MISTER.md`.
