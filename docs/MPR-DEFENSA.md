# MPR: bloque defensivo (basado en ESPN)
> Sustituido en la app por el MPR completo (`docs/MPR-COMPLETO.md`), que lo usa como dimensión D.


Módulo independiente en `sync/mpr/`. No importa nada del motor fantasy (`shared/reglas`), de las notas de cronistas ni de SofaScore, y su salida no lleva sus claves; una prueba lo comprueba.

## Qué mide
- **Portero**: remates a puerta recibidos = paradas + goles encajados (el `shotsFaced` de ESPN viene siempre a 0). Goles evitados = (1 − 0,70) · remates − goles encajados. `bruta = 50 + 18 · golesEvitados − tarjetas`.
- **Jugador de campo**: `bruta = 50 + impacto − castigo`.
  - `castigo = 3 · max(0, faltasNetas − faltasEsperadasDelPuesto) + 15 · amarillas + 50 · rojas`. Las faltas no siempre son malas: solo se castiga el exceso sobre lo normal del puesto (central 1,1 · lateral 1,3 · mediocentro defensivo 2,0 · mediocentro 1,6 · mediapunta 1,5 · extremo 1,25 · delantero 1,4 · desconocido 1,5, medias de StatsBomb abierto) y poco. Se descuenta una falta por tarjeta (la falta que la provoca ya está en las faltas). ESPN guarda la doble amarilla como una roja, sin la amarilla.
  - `impacto` (xG encajado en campo, aprobado por Miguel el 15-12-2026): `concedido = 0,7 · xG encajado + 0,3 · goles encajados` mientras estaba en el campo (mezcla de dos medidas del mismo peligro, no suma), `esperado = 1,3 · minutos / 90`, `impacto = clamp(12 · (esperado − concedido) · factorPerfil, ±30)`. `factorPerfil = peso defensivo del perfil / peso del central` (central 1, mediocentro defensivo 0,78, lateral 0,67, mediocentro 0,44, mediapunta y extremo 0,22, delantero 0,11; perfil desconocido 0,25).
- **Conversión común**: `nota = 6,5 + 3,5 · tanh((bruta − 50) / 35)`, entre 3 y 10, con una décima.
- **xG propio** (`modelos/xg.mjs`, `config/xg-v1.json`): logística con distancia, ángulo y cabezazo ajustada con 13.355 remates de StatsBomb abierto (LaLiga 2015/16-2020/21). xG medio 0,110 frente a tasa de gol 0,110; correlación 0,79 con el xG de StatsBomb (log-loss 0,297 frente a 0,272). Penalti fijo 0,76.
- **Estados**: `disponible`, `pendiente` (faltan minutos o estadísticas: sin nota y sin castigo) y `corregido` (la bruta cambió respecto a la guardada). `parcial` = sin remates del partido (solo disciplina, techo 6,5, menos confianza). `provisional` = partido sin terminar. Confianza = 100 · min(1, minutos/60) · cobertura.

## Límites (no se infieren)
- ESPN no da por jugador intercepciones, entradas, despejes, bloqueos ni pases largos: no se usan ni se reparten desde el equipo.
- El impacto en campo es una medida del equipo repartida por minutos y perfil, no de acciones individuales: dos centrales con los mismos minutos reciben lo mismo. Con un equipo muy dominante o muy débil el valor de referencia (1,3 xG por 90) sesga la nota; hay que calibrarlo con partidos reales de ESPN.
- Minutos: ESPN no los da; salen de las jugadas de cambio y expulsión. Los descuentos se suman al minuto (45'+1' = 46). Los puestos de ESPN vistos en un partido real son G, CD(-L/-R), CM(-L/-R), LM, RM, F, CF(-L/-R); los suplentes llegan como «SUB» y su perfil queda sin determinar.
- Penaltis, errores individuales y goles en propia puerta no se tratan aparte. Un penalti cuenta como remate de 0,76 xG.
- Faltas: ajustadas el 15-12-2026 a petición de Miguel (suavizado). El peso inicial 5 por falta castigaba al titular medio; ahora hay una referencia por puesto (`calibracion/faltas-statsbomb.mjs`, p90 de 3 a 4 faltas) y solo se castiga el exceso a 3 puntos por falta. Las referencias salen de partidos de 2015-2021 y del Barcelona en su mayoría: conviene recalcularlas con partidos de ESPN.

## Ejemplos (bruta, nota, confianza)
| Caso | Nota | Bruta | Confianza |
| --- | --- | --- | --- |
| Central 90 min, concede 0,5 xG y 0 goles | 7.6 | 61.4 | 100 |
| Central 90 min, concede 1,3 xG y 1 gol (equipo medio) | 6.6 | 51.1 | 100 |
| Central 90 min, concede 2,8 xG y 3 goles | 4.8 | 31.3 | 100 |
| Lateral 90 min, concede 0,5 xG y 0 goles | 7.2 | 57.6 | 100 |
| Mediocentro 90 min, concede 0,5 xG y 0 goles | 7 | 55.1 | 100 |
| Delantero 90 min, su equipo concede 0,5 xG y 0 goles | 6.6 | 51.3 | 100 |
| Central 10 min (cameo), sin concesiones | 6.7 | 51.7 | 16.7 |
| Central 90 min, 0,5 xG, 3 faltas y 1 amarilla | 5.9 | 43.7 | 100 |
| Central 90 min, 0,5 xG y 5 faltas | 6.5 | 49.7 | 100 |
| Mediocentro defensivo 90 min, 0,5 xG y 2 faltas (lo normal de su puesto) | 7.4 | 58.9 | 100 |
| Central 90 min, 0,5 xG y expulsado (roja) | 3.7 | 11.4 | 100 |
| Central 90 min sin datos de remates (solo disciplina) | 6.5 | 50.0 | 75 |
| Central sin minutos conocidos | pendiente | - | 0 |
| Portero: 0 remates | 6.5 | 50.0 | 100 |
| Portero: 3 paradas, 1 gol | 6.9 | 53.6 | 100 |
| Portero: 5 paradas, 1 gol | 7.9 | 64.4 | 100 |
| Portero: 0 paradas, 3 goles | 3.7 | 12.2 | 100 |

Partido real (Celta-Espanyol 1-1, 14-12-2026, fixture `fixtures/espn-celta-espanyol.json`): el portero Fortuño sale con 6,9 y Radu con 7,9; Febas (expulsado en el 90+4) con 3,4; el central Yoel Lago (97 min, 2,59 xG y 1 gol encajados) con 5,7. El Celta defendió un partido de muchos remates del Espanyol (25) y ningún defensa supera 6,5.

## Archivos
- `sync/mpr/config/{defensa-v1,xg-v1}.json`: pesos y parámetros versionados.
- `sync/mpr/defensa/`: `conversion`, `disciplina`, `estado`, `confianza`, `campo`, `enCampo`, `portero`, `index`.
- `sync/mpr/modelos/xg.mjs`; `sync/mpr/proveedores/espn/`: `entradas`, `minutos`, `remates`, `enCampo`, `perfil`, `texto`.
- `sync/mpr/calibracion/`: scripts manuales con StatsBomb abierto; `sync/mpr/fixtures/`: partido real reducido.
- `sync/seguridad/mpr-defensa.test.mjs` (31 pruebas), `sync/seguridad/mpr-integracion.test.mjs` (7) y sus líneas en `.github/workflows/pruebas.yml`.
- Integración: `sync/mpr.mjs` y `sync/mpr/integracion/` (ESPN, ventana de lectura, emparejado con Mister, registro), `.github/workflows/mpr.yml`, regla de lectura `mpr/{d}` en `firestore.rules` y `src/components/partido/MprDefensa.jsx` (enchufado en `PuntosJugador.jsx`).
- No se ha modificado ningún archivo del motor fantasy ni `shared/reglas`.

## Cómo se ve y se prueba
Método independiente y experimental, aparte de Mister, cronistas y mezclas: ninguna liga cambia y los puntos son los de siempre.
- `mpr.yml` corre cada 20 minutos (y a mano), lee de ESPN los partidos de la jornada actual que están en juego o terminaron hace menos de 36 h y guarda `mpr/j{n}` con una nota por jugador. Fuera de partidos termina en segundos sin llamadas a ESPN. La jornada y los partidos salen de `jornada/actual` y `jornadas/{n}`; los jugadores se emparejan por nombre con las reglas del emparejado existente y los dudosos quedan sin nota.
- En la app: abre un jugador de la jornada (hoja de puntos) y debajo de «Puntuación» aparece «MPR defensa · experimental» con su nota de 0 a 10, minutos, confianza y qué la explica. Si el jugador no tiene dato, no se pinta.
- Para quitarlo: borrar `mpr.yml` y la línea de `PuntosJugador.jsx`; no hay nada más enganchado.
