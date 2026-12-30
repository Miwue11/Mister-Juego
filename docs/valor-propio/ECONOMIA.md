# VALOR-001 · Precio propio y economía de liga

Estudio para el [PR #93](https://github.com/Miwue11/Mister-Juego/pull/93), revisión `1c89aa8`. Solo propuesta. Cifras en millones (M), ejemplos inventados. Ningún cambio en la app ni en el árbitro.

## 1. Qué probaría frente al modelo de Claude

**Antes** El precio de partida sigue influyendo aunque pase una temporada. **Propuesta** Mantener el valor el día del cambio y dejar que los partidos sustituyan poco a poco la estimación inicial.

Conservaría presencia × calidad y exponente 1,5 como referencia. El 0,621 frente a 0,613 de [PROPUESTA.md](PROPUESTA.md) no demuestra superioridad ni equivalencia. El intervalo de la diferencia incluye cero y hay solapamiento temporal. Además, ordenar bien a los jugadores no decide cuánto debe costar el primero.

En [modelo.mjs](modelo.mjs#L33-L51) solo envejecen los resultados. El peso inicial de presencia acaba representando `4/(4 + 1/(1−2^(−1/3))) ≈ 45 %` incluso tras infinitos partidos. La media del puesto figura en los parámetros pero no interviene en ese cálculo. Probaría esta variante sin precios externos.

1. Por puesto y sistema de puntos, calcular con datos anteriores al corte la proporción de apariciones `a0` sobre convocables y la media al jugar `q0`. Incluir a los suplentes sin minutos como ausentes. Si falta historial, usar las medias globales disponibles y, en último término, 0,5 y 4. Iniciar pares (suma, peso) de presencia y calidad en `(4a0,4)` y `(10q0,10)`.
2. Por partido finalizado con datos completos, actualizar presencia con `(S,W) ← (dS+x,dW+1)`, `d=2^(−1/3)`, `x=1` si jugó y 0 si no. Solo cuando juega, actualizar calidad igual con `d=2^(−1/30)` y sus puntos, incluso cero o negativos. Cada media es S/W. Dato ausente no equivale a cero.
3. Para los cuatro próximos partidos del club, `E=a·q·(b1+b2+b3+b4)/4`. Cada b vale 0 por baja confirmada para ese encuentro y 1 en los demás. Para bajas sin fecha cierta, usar solo ausencias confirmadas. Omitir estas bajas del aprendizaje de presencia para evitar penalizarlas dos veces.
4. Con N jugadores, mínimo `m=0,16` y presupuesto de precios M fijado al inicio, usar `w=max(0,E−1,3)^1,5` y `B=m+(M−Nm)·w/Σw`. El divisor 0,68 se cancela al normalizar. Exigir M≥Nm. Si todos los pesos son cero, repartir M/N. En una migración conservar el primer precio efectivo y el ajuste ya aplicado una sola vez. Para una liga nueva, fijar M por diseño, por ejemplo 3,5 M por jugador, y arrancar en B.

## 2. Cómo sube y baja el precio local

**Antes** Una venta por encima del mínimo empuja el precio al alza y quedarse sin comprador apenas informa al mercado. **Propuesta** Dos interesados reales pueden encarecer un jugador y varios cierres sin ofertas pueden abaratarlo.

Sustituir el incremento de [nuevoAjuste](../../shared/reglas/valor-clausulas.js#L9-L13) en el ensayo. Una observación por jugador y cierre diario de la liga, con pujas válidas de mánagers distintos al cierre. Usar solo jugadores de la máquina disponibles en venta pública durante todo el ciclo. Excluir ventas pactadas, cláusulas y ofertas automáticas. Sea P el precio local anunciado y L la segunda puja más alta.

| Resultado | Señal s |
|---|---:|
| Dos o más pujadores | `0,02 + 0,20·min(0,20,max(0,L/P−1))` |
| Un pujador o sin exposición completa | 0 |
| Ninguna puja con exposición completa y al menos dos posibles compradores con saldo suficiente | −0,02 |
| Ninguna puja en los demás casos | 0 |

Actualizar `u=limitar(0,90·u_anterior+s,−0,20,0,20)`, inicialmente cero. El objetivo local es `T=max(m,B·(1+u))`. La suma fija corresponde a B. Los precios locales pueden desviarse y no crean saldo por sí solos.

**Antes** El límite logarítmico admite una subida del 5,127 % y sumar los objetivos no garantiza que los precios diarios sumen lo mismo. **Propuesta** Limitar el cambio total que ve el usuario al 5 % diario, incluida la demanda.

Calcular `R=P·exp(0,05·tanh(4·ln(T/P)))`. Usar pasos de 0,001 M para precios y cobros. Redondear R al paso más próximo y acotarlo entre `max(m,techo(0,95P))` y `piso(1,05P)`, ambos al mismo paso. El paso actual de 0,01 M inmovilizaría al jugador de 0,16 M con un límite estricto.

**Ejemplo con paso de 0,001 M.** Con B=P=10 y pujas de 12 y 11, la segunda supera P un 10 %. Sale s=0,04, u=0,04, T=10,4 y mañana P=10,078. En un cierre posterior sin pujas con exposición suficiente, u baja a 0,016. Con otro igual pasa a −0,0056 y el objetivo queda en 9,944 si B sigue en 10.

## 3. Frenar la inflación sin cobrar dos veces

**Antes** A ocho mánagers les corresponden hasta 42 M por puestos, más las primas del once ideal. **Propuesta** Ajustar juntos los premios futuros según el dinero que quede en circulación y mostrar la escala antes de empezar la jornada.

Medir el saldo conjunto C, incluidas deudas con signo negativo, tras liquidar cada jornada. Los intercambios entre usuarios se compensan. Contar una sola vez pagos y cobros de la máquina, salarios y [premios efectivos](../../shared/reglas/jornadas.js#L6-L15). Fijar C₀ al terminar el reparto inicial y antes del primer mercado. Reajustarlo solo por entradas y salidas de mánagers, por su saldo neto.

Para la siguiente jornada usar `F` = media de las últimas cuatro jornadas del dinero neto retirado por la máquina, salarios y otros gastos externos, descontando ingresos externos distintos de premios. Con menos historial usar lo disponible. Sea G el máximo de premios configurados por puestos más once primas. Anunciar `k=limitar((F+0,25·(C₀−C))/G,0,1)` y multiplicar cada premio por k. Si G=0, k=0. Sin historial arrancar con k=1. Respetar los ceros por saldo negativo y no redistribuirlos.

Ejemplo con G=53, F=30 y C ocho millones por encima del objetivo. El máximo a repartir será 28 M, k=28/53. El primero cobraría 3,70 M de base. Si se paga el máximo y vuelven a salir 30 M, el exceso baja de 8 a 6 M. Si la máquina inyecta dinero de forma sostenida, incluso k=0 puede ser insuficiente. Registrar ese caso y revisar la economía antes de adoptar la regla. No activar salarios adicionales en este ensayo.

## 4. Casos especiales y prueba de aceptación

| Caso | Antes | Propuesta |
|---|---|---|
| Alta sin precio o salida | Falta una referencia inicial estable. | Dar al nuevo la media deportiva de su puesto y ajuste cero. Añadir a M su precio de entrada con el factor anterior `(M−Nm)/Σw` o M/N si Σw=0. Al salir, restar su B y recalcular. |
| Cambio de club | La previsión puede arrastrar el calendario anterior. | Conservar historial y precio, cambiar el calendario desde el alta y contar cada partido una vez. |
| Lesión larga o sanción | Una baja pesa como una suplencia. | Aplicar solo los ceros confirmados del horizonte y recuperar disponibilidad al alta o al cumplir la sanción. |
| Aplazado | La fecha prevista puede parecer una ausencia. | Contarlo al jugarse y liquidar los premios una vez, al cerrar la jornada completa. |
| Parón oficial | El precio puede seguir moviéndose sin fútbol. | Congelar la parte deportiva usando `B_parón=P_entrada/(1+u_entrada)` durante todo el parón. Así solo cambia el precio si cambia la demanda. Al volver, reanudar sin acumular días. |
| Temporada nueva | El antiguo precio puede condicionar todo el curso. | Reiniciar la demanda y mezclar las medias deportivas propias al 50 % con las del puesto. Conservar el saldo objetivo si continúa la liga. |

**Prueba para Claude.** Congelar parámetros antes de evaluar. Comparar por separado el original, solo el olvido de la semilla y la variante completa. Usar los mismos cortes, cuatro partidos posteriores completos, ceros por no jugar y medias calculadas solo con el pasado. Sin partes históricos, comparar con b=1 y ensayar las bajas aparte. Medir correlación de rangos, error absoluto en puntos, rotación del top 20 y días en el límite. Separar titulares, suplentes y altas. Para economía simular 12 jornadas con 4, 8 y 12 mánagers, con y sin salarios, registrando saldo por persona, premios, pujas sin rival y ventas desiertas. Rechazar cualquier variante que duplique un cierre, vulnere el suelo o el ±5 %, o deje saldos crecientes con premios ya en cero.
