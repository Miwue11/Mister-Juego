# VALOR-004 · Validación de fuentes de datos para 2027/28

**Conclusión:** Statpad no sirve como fuente principal. Todo apunta a que bebe de ESPN, así que no nos independiza de ella. La mejor pista es PitchAPI, que VALOR-003 no vio: gratis, permite guardar los datos y documenta entradas, intercepciones y despejes por jugador. Falta probarla con una clave y aclarar una cláusula sobre «daily-fantasy».

Recomiendo gastar 0 € y no cambiar todavía el orden decidido (ESPN, FutbolFantasy, Mister).

Estudio del 30-12-2026, sin registros, pagos, claves ni cambios en la app. Cada dato lleva su grado: **[C]** comprobado con datos o código, **[D]** leído en la web del proveedor sin probarlo, **[E]** estimación, **[H]** hipótesis.

## 1. Auditoría del informe de ChatGPT (VALOR-003)

**Correcto:** licencia, cuota y precios de Statpad, precios de Live Football API y BALLDONTLIE, cambio del BCE (1,0662) y todas las cuentas de consumo y coste, que he rehecho.

| Punto | Qué dice VALOR-003 | Qué he encontrado |
|---|---|---|
| Statpad como fuente principal | Alternativa a la actual | Mismo origen probable que ESPN (§2) |
| Pases clave en Statpad | No | Sí, se cuentan: el remate lleva asistente aunque no acabe en gol [D, muestra] |
| Respuestas 304 | No gastan cupo | Aclaración, no error: el diario de cambios no las admite, y su cuenta de 32 lecturas por partido ya incluye esas 24 [D] |
| Tiros de BALLDONTLIE | «Solo total y a puerta» | Da cada tiro con jugador, posición y xG [D] |
| Histórico de BALLDONTLIE | Desde 2010, profundidad por verificar | Los datos avanzados empiezan en 2025/26; antes vienen vacíos [D] |
| openplay para entrenar | Licencia CC BY 4.0, procedencia por verificar | Su diccionario guarda la dirección y la hora de extracción (`scraped_at`) de páginas de un tercero sin nombrar. La licencia del autor no aclara ese permiso [D] |
| Porcentajes de cobertura (34 %, 37 %, 60 %) | 35 datos con el mismo peso | Mezclan lo imprescindible con fotos, Segunda y notas de prensa. No miden si el MPR se puede calcular |
| Alternativas | Cuatro servicios y un archivo | Falta PitchAPI, la mejor candidata gratuita que he visto. También Highlightly |

## 2. Statpad, a fondo

- **Quién es:** Runtime LLC, condiciones sujetas a la ley de Nueva York [D]. No encontré opiniones independientes de usuarios.
- **Antigüedad:** recoge LaLiga desde noviembre de 2026. La primera versión de su cliente de Python es del 29-11-2026 [D].
- **Origen:** dice usar «third-party and publicly available sources» sin nombrarlas, y que puede dejar de cubrir algo si pierde el acceso [D].
- **Parecido con ESPN:** en su partido de muestra, el xG, el xA y los pases clave de 14 de 14 jugadores salen idénticos a los de ESPN con cuatro decimales. Lo midió otro hilo del proyecto en un solo partido; aquí no lo he repetido. Además, `shots_faced` vale siempre 0 en los dos [D/C]. Que copie de ESPN es [H], aunque muy probable.
- **Límites:** 2.500 consultas al mes, 1 por segundo. Al agotarlas no responde hasta el mes siguiente [D].
- **Correcciones:** cada dato lleva versión y puede cambiar tras el final, sin plazo [D]. El 29-12 cambió cómo cuenta las faltas y el 23-12 reasignó seis identificadores de jugador [D].
- **Uso:** permite mostrar y guardar los datos dentro de la app con plan activo. No hay garantía de servicio [D].

| Dato pedido | Statpad en LaLiga |
|---|---|
| Alineaciones y cambios | Sí [D] |
| Minutos | No por partido; se calculan con los cambios [D] |
| Goles, asistencias, autogoles, paradas, goles encajados | Sí [D] |
| Penaltis marcados, fallados y parados | Sí, tres tipos de jugada [D] |
| Doble amarilla frente a roja directa | **No documentado**: solo existe `red_card` [D] |
| Remates con lugar, jugador y parte del cuerpo | Sí [D, muestra] |
| Entradas, intercepciones, despejes por jugador y partido | **No**, solo por equipo [D] |
| Altas y bajas de plantilla | Deducidas de sus listas, sin decir si es traspaso o cesión [D] |
| Lesiones y sanciones | **No**: la lista de LaLiga llega vacía [D] |

**Veredicto:** no pasa como fuente principal ni como reserva automática. Protege si ESPN nos bloquea a nosotros, no si ESPN se apaga. No merece una cuenta ahora.

## 3. Otros proveedores

| Servicio | Qué aporta que no tengamos | Precio | Decisión |
|---|---|---|---|
| [PitchAPI](https://pitchapi.dev/pricing) | Entradas, intercepciones, despejes, bloqueos, duelos, pases progresivos, xG y dificultad de tiros a puerta | 0 €; directo 4,99 €/mes + IVA | **Probar** |
| [BALLDONTLIE](https://laliga.balldontlie.io/) | Lo mismo, minutos y lesiones con fecha de regreso | 39,99 USD/mes | Solo emergencia, un mes suelto |
| [Highlightly](https://highlightly.net/football-api/) | Ficha por jugador, sin lista pública de campos que haya podido leer | 0 €, 100 consultas al día | Segunda opción si PitchAPI falla |
| [Live Football API](https://www.live-football-api.com/docs) | Marca de doble amarilla y sancionados | 9,99 USD una vez | No: ESPN y FutbolFantasy ya lo dan |
| [SportScore](https://sportscore.com/developers/football-api/) | Nada. Alineaciones en 1 de cada 3 partidos | 0 €, con enlace obligatorio | No |
| [openplay](https://github.com/lmmaster/openplay) | Acciones de 2014 a 2026 para calibrar | 0 € | No, por procedencia dudosa |
| [Sportmonks](https://www.sportmonks.com/football-api/plans-pricing) | Estadística completa | 29 €/mes, xG aparte | No, fuera de presupuesto |
| [API-Football](https://www.api-football.com/pricing) | Nada en el plan gratis, limitado en temporadas | 0 € / 16 USD al mes | No |

### PitchAPI: por qué interesa y qué puede salir mal

**A favor [D]:** 15.000 consultas al día sin tarjeta, LaLiga con temporada actual y anterior, permiso para guardar los datos en nuestra base y usarlos en apps, sin atribución obligatoria.

**En contra:**
- Prohíbe usarla con productos de apuestas o «daily-fantasy» [D]. La Liguilla es de temporada completa y entre amigos, pero sigue siendo un fantasy. **Hace falta su confirmación por escrito.**
- La lleva una sola persona, no nombra empresa ni origen de los datos y puede cambiar el plan gratis. El 28-12 pasó el directo a pago [D].
- `redcard` no distingue doble amarilla de roja directa [D]. En el juego son −3 y −6, así que no puede puntuar expulsiones ella sola.
- No publica lesiones ni cuánto tarda en cargar un partido terminado [D].
- Los nombres de sus campos se parecen a los de FotMob [H]. Puede compartir raíz con ESPN más arriba [H].
- No concede derechos sobre los datos originales, y quien la usa responde si alguien reclama (§4 y §8) [D]. Un sí por escrito aclara el uso, no esto.

## 4. Cobertura real frente a lo que usa la app

«Hoy» es lo que ya leemos. PitchAPI y Statpad no se han probado con clave.

| Dato que usa la app | ESPN (hoy) | FutbolFantasy (hoy) | PitchAPI gratis | Statpad gratis |
|---|---|---|---|---|
| Alineación, cambios, goles, asistencias | Sí [C] | Sí [C] | Sí [D] | Sí [D] |
| Minutos | Calculados [C] | Sí [C] | Sí [D] | Calculables [D] |
| Doble amarilla o roja directa | Sí, en el texto de la jugada [C] | Sin comprobar aparte | **No** [D] | Sin documentar |
| Penalti fallado | Sí [C] | Sin comprobar aparte | Deducible: tiro de penalti sin gol [H] | Sí [D] |
| Penalti cometido | Sí [C] | Sí [C] | Sin documentar | Sin documentar |
| Paradas, goles encajados, faltas | Sí [C] | Sí [C] | Sí [D] | Sí [D] |
| Remates con lugar | Sí [C] | **No** [C] | Sí [D] | Sí [D] |
| Dificultad de los tiros a puerta (xGOT) | No | No | Sí [D] | No |
| Entradas, intercepciones, despejes, duelos | **No** [C] | Sin comprobar | **Sí** [D] | No |
| Pases progresivos, pérdidas | No | No | Sí [D] | No |
| Once probable | No | Sin evaluar | Sí, unas 48 h antes [D] | Repetición de los 5 últimos |
| Lesiones y sanciones | No | Sí [C] | No | No |
| Notas de Marca, AS, MD y SofaScore | No | Sí [C] | No | No |

Todo lo que usa el MPR actual ya está cubierto por ESPN. Lo que falta es lo individual de defensas, medios y porteros, y el único candidato gratuito para eso es PitchAPI.

## 5. Qué podemos calcular nosotros

| Cálculo | Viabilidad | Cómo |
|---|---|---|
| Minutos efectivos | Ya se hace | Falta guardar la parte (primera o segunda) además del minuto |
| Goles encajados en el campo | Ya se hace, con un fallo | Ver abajo |
| xG propio | Ya se hace | Correlación de 0,79 con el de StatsBomb [C]. Aplicarlo a las coordenadas de cualquier fuente para no cambiar de escala |
| Probabilidad de ser titular | Viable | Titularidades recientes con olvido, descanso entre partidos y bajas confirmadas. Debe ganar a «repite el último once» |
| Once probable | Viable | Los 11 más probables que encajan en la formación habitual |
| Disponibilidad | Parcial | Baja, duda, sancionado o sin datos. Contar tarjetas da «posible sanción», nunca una segura |
| Rendimiento por puesto | Viable | Comparar cada acción por 90 minutos con su puesto, no con todos |
| Entradas, despejes, intercepciones | **No** | No se deducen del total del equipo |

**Fallo encontrado en el código actual [C].** ESPN da «45'+3'» y el código lo convierte en minuto 48. Un cambio en el descanso se apunta en el 46. Por eso un gol del 45+3 se le cuenta al que entra en el descanso y no al que sale. Lo he reproducido con el código del MPR; no sé cuántos partidos reales afecta.
- **Antes:** un suplente que sale en la segunda parte puede cargar con un gol de la primera.
- **Propuesta:** guardar en qué parte ocurre cada jugada. El gol contará a quien estaba jugando.

**Desconocidos que hoy cuentan como cero [C].** Si faltan los remates, `decisivas.mjs` toma los penaltis fallados como 0. Y un penalti fallado sin nombre se pierde sin aviso.
- **Antes:** un penalti fallado podía no restar porque nadie sabía que faltaba el dato.
- **Propuesta:** ese dato queda «pendiente» y la nota se marca provisional.

## 6. MPR 2: propuesta y efecto en el precio

**El problema de hoy.** En un central, el 69 % de la nota sale de lo que concede el equipo. Dos centrales con los mismos minutos reciben casi lo mismo, juegue bien uno y mal el otro.

**Cuatro cambios** (los tres primeros, en el prototipo `mpr2.mjs`, con 7 pruebas en verde):
1. **Defensa:** mitad equipo, mitad acciones propias comparadas con su puesto.
2. **Lo que falta:** se estima a medio camino entre lo visto en su partido y lo normal de su puesto. Nunca es cero.
3. **Portero:** goles evitados según la dificultad de cada tiro, si se conoce.
4. **Equilibrio final por puesto:** ajustar media y dispersión para que ningún puesto parta con ventaja. Necesita una temporada de datos.

Simulación con el código actual y el prototipo. Las puntuaciones individuales son inventadas para ver el efecto, no son jugadores reales:

| Caso | MPR actual | MPR 2 sin datos individuales | MPR 2 con ellos |
|---|---:|---:|---:|
| Central, gran partido, su equipo encaja 3 | 5,2 | 5,7 | 6,9 |
| Central, mal partido, su equipo encaja 3 | 5,2 | 5,7 | 5,2 |
| Central, gran partido, portería a cero | 7,2 | 6,9 | 7,6 |
| Central flojo, portería a cero | 7,2 | 6,9 | 5,8 |
| Lateral, gran partido, su equipo encaja 3 | 5,7 | 6,1 | 7,1 |
| Mediocentro defensivo, gran partido, encaja 3 | 5,3 | 5,7 | 7,1 |
| Portero, 2 paradas y 2 goles muy difíciles | 5,1 | 5,1 | 6,0 |
| Portero, 2 paradas y 2 goles fáciles | 5,1 | 5,1 | 4,3 |

En el Celta-Espanyol real (J16), sin datos individuales, los 6 centrales pasan de 5,8 a 6,0 de media y los 2 delanteros de 6,0 a 6,1 [C]. Es un solo partido.

Los pesos del 50 % son un punto de partida [H]. La nota indica qué parte sale de datos y cuál se ha estimado.

**Calibración** (método propuesto por ChatGPT):
1. En partidos completos de la 25/26, ocultar datos imitando las ausencias reales y comparar con la nota completa, por puesto.
2. Probar 0, 0,25, 0,5, 0,75 y 1 por separado para la defensa y para las dimensiones que faltan, ajustando solo con jornadas anteriores.
3. Fijar los valores y probar una sola vez en jornadas de la 26/27 no usadas. Se adopta solo si predice mejor que el MPR actual.

- **Datos ausentes. Antes:** lo que faltaba se suponía igual que el resto del partido. **Propuesta:** se acerca a lo normal del puesto y se avisa de que es una estimación.
- **Porteros. Antes:** un gol imparable restaba igual que uno fácil. **Propuesta:** restará según lo difícil que fuera el tiro.
- **Equilibrio por puesto. Antes:** unos puestos podían partir con ventaja. **Propuesta:** un partido igual de bueno dará una nota parecida en cualquier puesto.

**Valor de mercado.** No cambio la fórmula, que lleva otro hilo. Con datos individuales subiría el precio de buenos defensas en equipos que encajan mucho y bajaría el de los flojos en equipos fuertes [H]. Con dificultad de tiros, quizá sobre el 25 % extra puesto a mano a los porteros; hay que medirlo. Una liga no debe mezclar dos versiones del MPR en la misma temporada.
- **Antes:** un central valía casi lo que su equipo dejaba de encajar.
- **Propuesta:** valdría también por lo que él hace, y se notaría en sus puntos y en su precio.

## 7. Arquitectura recomendada

Hoy el MPR lee ESPN y busca pareja por nombre con los jugadores de Mister. Propongo cinco piezas:

1. **Adaptadores**, uno por proveedor. Solo ellos conocen sus nombres de campos. Todos devuelven el mismo formato.
2. **Identidad propia.** Un `jugadorId` nuestro que no cambia nunca, con equivalencias `{proveedor, idExterno, desde, hasta, método}` y los clubes por fechas. Los dudosos van a revisión manual. PitchAPI y Statpad ya han cambiado identificadores este otoño, así que un id conocido se comprueba con nombre y club.
3. **Un partido, un documento** en Firestore, descargado una vez y leído por todas las ligas. Cada bloque (sucesos, remates, acciones) lleva `{valor, fuente, leído, versión, calidad}` y calidad es `completo`, `parcial`, `pendiente` o `corregido`.
4. **Validador.** 11 titulares por equipo, goles que suman el marcador, minutos coherentes y ningún campo ausente convertido en cero.
5. **Selector de fuente.** Cada bloque tiene un solo dueño por partido y no se mezclan fuentes dentro de un bloque.

**Lecturas.** Seis en juego y cuatro después (+1 h, +3 h, +24 h, +72 h). Si algo cambia, se guarda la versión anterior y se recalcula. Con la jornada cerrada solo se anota la diferencia, salvo que decidas otra cosa.

**Caídas.** Tres fallos seguidos pausan al proveedor una hora. A las 2 h del final sin lectura completa entra la reserva, y a las 12 h Mister, como en PROPUESTA §4. El cambio es automático solo entre fuentes que hayan pasado el ensayo. Un bloqueo no se intenta esquivar: se pasa a la siguiente.

**Consumo.** Un contador por proveedor y mes: avisa al 70 % y al 90 % deja solo las lecturas finales.

- **Antes:** si ESPN cambiaba algo, había que tocar el MPR y el emparejado.
- **Propuesta:** solo se cambia un adaptador. El usuario ve «pendiente» unas horas en vez de una nota equivocada.

### Consumo para 380 partidos

Estimación de `consumo.mjs` [E]. Incluye 10 partidos aplazados leídos dos veces, un 5 % con rectificación y un mes con seis jornadas (60 partidos). El día fuerte son 10 partidos, varios a la vez.

| Plan de lectura | Por partido | Temporada | Mes fuerte | Día fuerte | Cupo usado |
|---|---:|---:|---:|---:|---|
| ESPN como hoy | hasta 108 | hasta 64.459 | 8.712 | 1.152 | Sin cupo publicado |
| ESPN con el plan propuesto | 11 | 5.549 | 784 | 114 | Sin cupo publicado |
| PitchAPI gratis | 26 | 10.874 | 1.622 | 262 | 1,7 % del día |
| Statpad como principal | 32 | 14.421 | 2.112 | 326 | 84,5 % del mes |

Hoy se relee cada partido cada 20 minutos hasta 36 horas desde su inicio. Es un máximo teórico, porque GitHub retrasa ejecuciones. Reducirlo quita más del 90 % de las consultas y el riesgo de que nos corten.

Con PitchAPI, las 17 jornadas ya jugadas serían 1.020 consultas y la 25/26 entera 2.280: caben en un día.

## 8. Plan de pruebas

Aislado: en la rama de estudio, sin escribir en Firebase ni publicar datos en el repositorio ni en los registros.

**Jornadas:** la J16 (Celta-Espanyol tiene doble amarilla en el 90+4 y penalti fallado en el 90+7), la J12 (partido de muestra de Statpad) y una entre semana con algún partido movido. Los casos que falten se buscan en las 17 jornadas y en la 25/26.

| Caso | Qué debe pasar |
|---|---|
| Doble amarilla / roja directa | −3 o −6 según ESPN. Si la fuente no lo aclara, pendiente |
| Penalti fallado | Resta al lanzador; distingue fuera de parado |
| Autogol | Marcador correcto, resta al autor y no cuenta como tiro suyo |
| Gol anulado por VAR | Desaparece de goles, asistencias y encajados |
| Cambio en el minuto de un gol | Decide el orden de las jugadas. Sin orden fiable, pendiente |
| Portero sustituido | Cada uno carga solo con sus goles y tiros |
| Jugador traspasado | Mismo id propio, club según la fecha |
| Partido aplazado | Conserva su jornada y se relee entero |
| Rectificación posterior | Nueva versión y diferencia registrada |

**Para aprobar una fuente:** 100 % en goles, expulsiones y penaltis; 99 % en alineaciones y minutos (±2); 98 % de jugadores identificados y ninguno mal asignado; xG propio con correlación de 0,95 o más frente al de ESPN; datos completos antes de 3 h en el 95 % de los partidos. Son umbrales propuestos.

Con muestras públicas ya se han probado la lectura de ESPN y el prototipo. El resto exige una clave.

### Qué necesito, por qué y qué espero
1. **Preguntar a PitchAPI** si acepta un fantasy privado, gratuito y de temporada. Sin un sí por escrito, no se usa.
2. **Una clave gratuita de PitchAPI** creada por ti con tu correo y guardada como secreto de GitHub, nunca en el chat. Espero comprobar los campos de defensas y porteros.
3. **Permiso para un workflow manual temporal** en la rama de estudio. Espero un resumen con porcentajes, sin datos de jugadores. Se borra al terminar.

## 9. Coste por temporada

Diez meses, con IVA del 21 % supuesto y 1 € = 1,0662 USD [E].

| Tope | Qué se compra | Gasto | Qué ganas |
|---|---|---:|---|
| **0 €** | ESPN, FutbolFantasy y, si pasa la prueba, PitchAPI gratis | 0 € | Todo el MPR actual más las acciones individuales tras el partido |
| 50 € | PitchAPI Pro, 8 meses | 48,30 € | Solo el directo; las notas finales no cambian |
| 150 € | PitchAPI Data, 10 meses | 120,88 € | Directo, archivo desde 2009 y descargas en bloque. No lo necesitamos |
| Emergencia | BALLDONTLIE, un mes suelto | 45,38 € | Otra fuente si fallan las gratuitas |

## 10. Riesgos y soluciones

| Riesgo | Solución |
|---|---|
| ESPN cambia o corta; sus condiciones prohíben la extracción automática | Menos lecturas, todo guardado y reserva ya probada |
| PitchAPI dice que no, cierra o pasa a pago | Es un añadido: el MPR 2 funciona sin ella y sin castigar a nadie |
| Varias fuentes comparten origen y fallan a la vez | No contarlas como independientes. FutbolFantasy se queda como reserva |
| Doble amarilla confundida con roja | Decide ESPN; si no está claro, pendiente |
| FutbolFantasy cae: sin lesiones, sanciones ni notas | Última lectura buena con su fecha y, a los 3 días, Mister |
| Jugadores mal emparejados | Id propio, revisión manual y nunca adivinar |
| Las notas cambian de escala a mitad de temporada | Versión del MPR fija de agosto a mayo |

## 11. Fases

| Fase | Cuándo | Qué | Condición para seguir |
|---|---|---|---|
| 0 | Enero de 2027 | Pregunta a PitchAPI, clave y tres jornadas | Pasa los umbrales |
| 1 | Febrero | Arreglar el descanso y los ceros, y bajar lecturas de ESPN | Tu visto bueno |
| 2 | Febrero y marzo | Formato común e ids propios, sin que se note en la app | Mismos resultados que hoy |
| 3 | Marzo a mayo | MPR 2 en paralelo, sin puntuar | Predice mejor que el actual |
| 4 | Junio y julio | Ids definitivos y Mister como último recurso | Tres jornadas reconstruidas sin Mister |
| 5 | Agosto | Estreno en la 27/28 | Tu decisión |

- **Antes:** las notas y los precios dependían de una sola lectura de ESPN emparejada con Mister.
- **Propuesta:** habrá reserva y jugadores propios. Si algo falla, verás «pendiente» y luego el dato bueno.

## 12. Recomendación

1. **0 €** en 2027/28. Pagar solo mejora el directo.
2. **Mantener ESPN, FutbolFantasy y Mister**, el orden ya decidido.
3. **Descartar Statpad** como fuente automática.
4. **Probar PitchAPI** como añadido para defensas, medios y porteros. Si responde que sí y aprueba, propondría el orden ESPN, PitchAPI, FutbolFantasy y Mister. **Eso cambiaría tu decisión anterior y necesita tu visto bueno.**
5. **No estrenar el MPR 2** hasta que gane al actual con datos reales.

Lo que haría cambiar esta recomendación: una negativa de PitchAPI, campos vacíos en LaLiga o más de 3 horas de retraso habitual.

## Fuentes

Consultadas el 30-12-2026; varias webs llegaron como copia de los dos días anteriores.
- Statpad: [LaLiga](https://statpad.dev/laliga-api/), [fútbol](https://statpad.dev/docs/soccer), [cobertura](https://statpad.dev/docs/coverage), [límites](https://statpad.dev/docs/get-started/rate-limits), [cambios](https://statpad.dev/docs/changelog), [condiciones](https://statpad.dev/terms/), [muestra](https://statpad.dev/samples/laliga-atletico-barcelona/plays.json), [cliente](https://pypi.org/project/statpad/0.2.0/)
- PitchAPI: [condiciones](https://pitchapi.dev/terms), [precios](https://pitchapi.dev/pricing), [LaLiga](https://pitchapi.dev/leagues/laliga-spain), [sucesos](https://pitchapi.dev/docs/events), [jugadores](https://pitchapi.dev/docs/player-stats), [remates](https://pitchapi.dev/docs/shots), [métricas](https://pitchapi.dev/docs/metrics), [alineaciones](https://pitchapi.dev/docs/lineups), [cambios](https://pitchapi.dev/docs/changelog), [quién la lleva](https://pitchapi.dev/about)
- Otros: [BALLDONTLIE](https://laliga.balldontlie.io/) y [condiciones](https://www.balldontlie.io/terms), [diccionario de openplay](https://raw.githubusercontent.com/lmmaster/openplay/main/DATA_DICTIONARY.md), [condiciones de SportScore](https://sportscore.com/developers/terms/), [BCE](https://www.ecb.europa.eu/stats/policy_and_exchange_rates/euro_reference_exchange_rates/html/eurofxref-graph-usd.en.html)
- Proyecto: [VALOR-003](https://github.com/Miwue11/Mister-Juego/blob/4445de082866d881941bd72a63e2b85437b651c6/docs/valor-propio/FUENTES-ALTERNATIVAS.md), [PROPUESTA del valor propio](https://github.com/Miwue11/Mister-Juego/pull/93), `docs/MPR-COMPLETO.md` y la [comparación de Statpad con ESPN](https://github.com/Miwue11/Mister-Juego/pull/83#issuecomment-8216752213)
