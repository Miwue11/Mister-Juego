# Valor de mercado propio (VALOR-001 y VALOR-002) · propuesta conjunta

**Estado:** estudio, versión 4. Nada está conectado a la app ni al árbitro. Decide Miguel. Incluye lo aceptado de
[ECONOMIA.md](https://github.com/Miwue11/Mister-Juego/blob/chatgpt/valor-001/docs/valor-propio/ECONOMIA.md) y
[SIN-MISTER.md](https://github.com/Miwue11/Mister-Juego/blob/chatgpt/valor-002/docs/valor-propio/SIN-MISTER.md) (ChatGPT).

**Requisitos de Miguel (30-dic-2026):**
1. Ningún jugador pasa de 26 M.
2. En los parones el precio sigue moviéndose según los últimos partidos.
3. El precio se rige por MPR, puntúe como puntúe cada liga.
4. Al acabar la 26/27 el juego funciona sin Mister, que queda solo como último recurso si fallan ESPN y la reserva.
5. Las pujas siguen libres: el techo es solo del valor.
6. Los porteros titulares con buena media valen de media entre 10 y 14 M.
7. Sin proveedores de pago: es para él y sus amigos (de 3 a 5 ligas).
8. Los premios siguen fijos.

## 1. La fórmula (`modelo.mjs`)
1. **Presencia** `a`: media con olvido de «jugó / no jugó» (mitad de peso a los 3 partidos). Una baja confirmada no cuenta.
2. **Calidad** `q`: media con olvido de sus puntos MPR cuando juega (mitad a los 30 partidos).
3. **Puntos esperados**: `E = a · q`, y un 25 % más si es portero, porque el MPR ve menos trabajo suyo. El precio de partida da el primer `a` y `q`, y se va olvidando.
4. **Parón**: pasados 4 días sin jugar, `E` se acerca a la media de sus últimos 5 partidos. Peso `0,8 · (1 − 2^(−días/14))`; vuelve a 0 al jugar.
5. **Precio objetivo**: `V* = 0,16 + 25,84 · (1 − exp(−(máx(0, E − 1,56)/s)²))`. Crece cada vez más deprisa y se frena cerca de 26 M.
   `s` (4,14 de partida) se busca cada día para que la suma de los objetivos sea fija; si no se puede, avisa. El ajuste de cada liga no entra en esa suma.
6. **Precio de mañana**: recorre un 10 % de la distancia al objetivo, con un tope de ±5 % exacto. El día de apertura entra ya bajo el techo.
7. **En cada liga**: ajuste de ±20 % según la segunda puja, encogido cerca del techo: `V*·(1 + u·(1 − V*/26))` si sube.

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

## 3. Economía
Los premios siguen fijos, como hoy (Miguel, 30-dic-2026). Se descartan los premios variables y el fondo de ECONOMIA.md.

## 4. Datos: ESPN, reserva y Mister al final
Orden decidido por Miguel (30-dic-2026): ESPN primero, después una reserva gratuita y Mister solo como último recurso. Sin proveedores de pago.

| Dato | Primera | Reserva | Último recurso |
|---|---|---|---|
| Onces, minutos, goles, asistencias, tarjetas, penaltis | ESPN (170 de 170 partidos) | Statpad, luego FutbolFantasy | Mister |
| Paradas, faltas, pases clave, remates y minuto de cada uno | ESPN | Statpad, luego FutbolFantasy | **Nada** |
| Lugar de cada remate (de ahí salen el xG y el xA) | ESPN | Statpad; si cae también, media según el tipo de remate | **Nada** |
| Plantillas y dorsales | ESPN (242 de los 245 de más de 1 M) | FutbolFantasy, página de cada equipo | Mister |
| Puesto fantasy | FutbolFantasy (244 de 245) | ESPN; una vez fijado, se guarda | Mister |
| Calendario | ESPN | FutbolFantasy; openfootball solo para fechas | Mister |
| Lesiones y sanciones | FutbolFantasy (85 lesionados con fecha; página de sancionados) | **No hay** | Mister |
| Notas de Marca, AS, MD y SofaScore | FutbolFantasy | **No hay** | Mister |

**Prueba de la reserva.** 51 partidos de J1 a J17 (3 por jornada), 1.604 actuaciones, comparando FutbolFantasy con ESPN. 6 jugadores sin pareja.
- Coinciden: goles, asistencias, rojas, penaltis cometidos y goles en propia, 100 %; faltas, 99,8 %; amarillas, 99,2 %; paradas, 99 %;
  minutos con 2 o menos de diferencia, 99,4 %. Los pases clave casi siempre (correlación 0,997).
- El xG se sustituye por la media de cada tipo de remate (gol, a puerta, fuera, bloqueado), calculada en las jornadas pares y probada en las
  impares, y al revés. Correlación con el xG de ESPN: 0,70; xA, 0,76.
- **Puntos MPR con la reserva:** en los porteros, iguales en el 99 %. En los de campo, iguales en el 64 %, a 1 punto o menos en el 98 % y a más
  de 2 en el 0,1 %; 0,2 puntos más altos de media. La prueba cuenta cada gol igual en las dos fuentes.
- El puesto exacto del once (lateral, extremo…) no se ha leído de FutbolFantasy: se usa el que ya tenía el jugador. Con solo su puesto general,
  el 96 % queda a 1 punto o menos.

**Alternativas de [FUENTES-ALTERNATIVAS.md](https://github.com/Miwue11/Mister-Juego/blob/chatgpt/valor-003/docs/valor-propio/FUENTES-ALTERNATIVAS.md)** (ChatGPT, VALOR-003), contrastadas en las webs de cada proveedor el 30-dic-2026:
- **Statpad, gratis** (2.500 consultas al mes, sin tarjeta, con cuenta y clave; permite guardar los datos en la app). Trae todo lo que usa el MPR, también los
  pases clave (el asistente de cada remate). **No es independiente de ESPN:** en su partido de muestra (Atlético-Barcelona, J12) el xG, el xA y los pases
  clave de los 14 jugadores con remate o pase salen idénticos a los de ESPN con cuatro decimales. Sirve si ESPN nos bloquea a nosotros, no si se
  apaga su fuente. Va delante de FutbolFantasy porque el MPR sale igual. Datos de LaLiga desde noviembre de 2026, sin garantía de servicio.
- **BALLDONTLIE, 39,99 USD al mes:** remates con posición y xG (temporada en curso), pases clave, entradas, paradas y lesiones. Es la mejor de pago y se
  puede contratar un mes suelto si fallan las gratuitas. No se contrata ahora.
- **Live Football API** (9,99 USD una vez) y **SportScore** (gratis): no añaden nada que no den ya ESPN o FutbolFantasy para este uso.
- Nada de esto se ha probado con una cuenta ni desde Actions.

**Cómo se detecta el corte.** Una lectura vale solo si responde y está completa. Tiempos propuestos, por ajustar en el ensayo:
1. Partido completo: 11 titulares por equipo, los goles de los jugadores suman el marcador, hay cambios con minuto y, en ESPN, remates con posición.
2. En juego: si ESPN falla se conserva lo último leído y se reintenta en cada pasada (20 min).
3. **2 horas después del final** sin lectura completa de ESPN: ese partido entero pasa a Statpad y, si tampoco está completo, a FutbolFantasy.
   Queda marcado «reserva».
4. **12 horas después** sin ninguna de las tres: Mister. No hay MPR posible, así que el partido se puntúa con el Mixto de Mister, como ya hace hoy
   una liga de MPR sin datos (`RESERVA_MPR`), y no mueve el precio hasta tener MPR.
5. Si tampoco hay Mister: «pendiente» y se conserva el último precio.
6. Nunca se mezclan dos fuentes en un partido. Si ESPN vuelve antes de cerrar la jornada, se recalcula una vez; después no se toca.
7. Datos diarios (plantillas, lesiones, sanciones): se descarta una lectura con menos de 20 equipos, menos de 18 jugadores en alguno o un 20 % menos
   que la anterior. Se usa la última buena y, a los 3 días, la siguiente fuente. Una página de lesionados vacía también se descarta.
8. Aviso a Miguel con 3 partidos seguidos en reserva o al usar Mister. ESPN se vuelve a probar en cada pasada.

**Lo que hay que saber**
- FutbolFantasy es a la vez reserva de ESPN y fuente principal de lesiones, sanciones y notas: si cae, solo queda Mister para eso.
- Mister como último recurso obliga a mantener su lectura, la cuenta con una liga y la tabla de identificadores después de junio, aunque no se use.
- No se ha medido cuánto tarda FutbolFantasy en completar un partido al acabar.
- Las condiciones de ESPN prohíben la extracción automática y el aviso legal de FutbolFantasy (§4) no cede derechos de explotación. Cualquiera puede
  cortar el acceso: se guarda todo lo leído.
- Hay que pasar los identificadores de Mister a propios, con una tabla de equivalencias.

## 5. Calendario propuesto
1. **Segunda vuelta 26/27:** ensayo en paralelo, sin que cuente. Leer todo de las dos fuentes y comparar.
2. **Junio de 2027** (la J38 es el 30 de mayo): dejar Mister como último recurso, cerrar los datos propios y migrar identificadores.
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
