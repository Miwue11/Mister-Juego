# MPR completo (experimental)

Una nota de 0 a 10 por jugador que une **creación (C)**, **defensa (D)** y **acciones decisivas (A)** con los datos de ESPN. Es un método **aparte**: no entra en ninguna liga, no cambia puntos ni mezclas y no usa notas de cronistas ni SofaScore. Se calcula cada 20 min (`mpr.yml`) y se guarda en `mpr/c{n}`; la app lo enseña en la hoja de puntos del jugador.

## Cómo se calcula
1. **Perfil**: por el puesto y la formación del once de ESPN (portero, central, lateral, pivote, mediocentro, mediapunta, extremo, delantero). Los suplentes no traen puesto: se usa la posición de Mister (DF→lateral, MC→mediocentro, DL→delantero) y se marca «aproximado».
2. **C creación** (campo): xA 35 %, xG propio 30 %, grandes ocasiones creadas 20 %, pases clave 15 %. Cada uno por 90 min y comparado con los titulares de su perfil (StatsBomb abierto, `config/referencias-v1.json`) → percentil → z → `S = 50 + 16,67·z`. Con menos de 60 min se acerca a 50.
   - xG propio: el modelo logístico de `config/xg-v1.json` sobre las coordenadas de ESPN, sin penaltis. xA = xG de los remates que asistió («Assisted by» en el texto de ESPN); pase clave = remate asistido; gran ocasión = xG ≥ 0,20.
3. **D defensa**: el bloque defensivo de siempre (el gol en propia cuenta como gol encajado de su equipo, con xG 0,5; y el culpable pierde 8 de bruta por propia y 10 por penalti cometido) (`docs/MPR-DEFENSA.md`: portero por paradas, campo por xG/goles encajados con él en el campo y disciplina), con el factor de perfil apagado porque el peso ya lo pone la dimensión.
4. **A decisivas** (campo): `S = 50 + 50·tanh(s/45)`, `s = 30·gol + 15·penalti marcado + 20·asistencia − 45·propia − 40·penalti fallado − 35·expulsión − 10·gran ocasión fallada` (xG ≥ 0,30, sin gol, no bloqueada). Sin nada decisivo es 50.
5. **Pesos por perfil** (C/P/D/E/A): central 10/15/45/20/10, lateral 20/20/30/20/10, pivote 15/25/35/15/10, mediocentro 25/30/20/15/10, mediapunta 35/25/10/20/10, extremo 35/20/10/20/15, delantero 40/10/5/20/25, portero D 35 (+ errores 15 y otros 50 no disponibles).
6. **No disponibles**: progresión (P) y eficacia (E) no salen de ESPN; su peso se reparte en proporción entre las dimensiones que sí hay (`cobertura` = peso original de las disponibles). Si el partido no trae remates, también C queda fuera.
7. **Nota** = `6,5 + 3,5·tanh((bruta−50)/35)`, entre 3 y 10, una décima. **Confianza** = `100·min(1, min/60)·cobertura` (un jugador de campo ronda 55-70 %, un portero 35 %).

## Límites
- La referencia histórica es de LaLiga 2015-2021 en StatsBomb abierto (muchos partidos del Barcelona): sube algo el listón de la creación. Recalibrar con partidos de ESPN cuando haya jornadas.
- xG sin presión ni tipo de pase; el xA depende de que ESPN escriba el asistente (en 212 de 276 remates de la J16 lo hizo).
- Defensa: ESPN no da intercepciones ni entradas por jugador; D sale de disciplina y de lo que concede el equipo con él en el campo.
- Asistencias cuentan en C (xA) y en A (asistencia): es deliberado, A premia el resultado y C la calidad de la ocasión.

## Probar
`node --test sync/seguridad/mpr-completo.test.mjs`. A mano: workflow «MPR experimental» con `jornada` y `sin_ventana=1`. Para quitarlo: borrar `mpr.yml` y la línea de `PuntosJugador.jsx`.

## Puntos fantasy MPR (experimental)
Además de la nota, cada jugador lleva unos **puntos MPR** de prueba (`config/puntos-v1.json`, `integracion/puntosFantasy.mjs`), sin capitán y sin tocar ninguna liga:
- **Nota → puntos**: `clamp(round(3,5 + 2·(nota − 6)), −4, 12)`; 6,0 = 4, 7,0 = 6, 8,0 = 8, 9,0 = 10. Calibrada con la J16 contra el Mixto 2 de Mister (media 4,3 puntos; ~1,7 por punto de nota). La primera versión, 5·(nota − 6), quedaba ~1,6 puntos por debajo de media. Con menos de 45 min el centro baja hasta 2 puntos (Mister puntúa 2,2 de media por debajo de 30 min).
- **Eventos del juego** (`puntosEvento`, sin cambiarlo): gol según el puesto, penalti +3, doble amarilla −3, roja −6.
- **Nuevos solo del MPR**: asistencia +2 (portero y defensa) o +1 (medio y delantero), penalti fallado −2, gol en propia −2 (−2 es el valor de Comunio).
- La nota ya baja por rojas, propias y penaltis fallados (dimensiones D y A); el doble efecto es el mismo que tiene Mister, que suma sus eventos encima de la nota.

## Como método de puntuación de una liga
- Es una fuente más, `mpr` («MPR (experimental)»), junto a Marca, AS, MD y SofaScore. Se elige en la fórmula de la liga: presets «MPR experimental (solo)» y «Mixto 2 de Mister 50 % + MPR 50 %», o a mano como cualquier fuente en un grupo. Cambiar la fórmula sigue pasando por la votación de la liga.
- El árbitro (`sync/notas.mjs` → `sync/notas/mprFuente.mjs`) copia los puntos MPR de `mpr/c{n}` a `notas/j{n}`. Las ligas que no la usan ni lo notan; el capitán y el resto de reglas se aplican igual que con cualquier fuente.
- Sin puntos MPR de un jugador (sin pareja o sin datos), una liga solo de MPR le pone el Mixto de Mister (Marca, AS, MD y SofaScore al 25 %, `RESERVA_MPR`); en una mezcla cuentan las demás fuentes. Sin ninguna nota, los puntos de Mister.
- Colores (`nivelNota`, `nivelDimension`; mismos tonos que los puntos): nota < 5 rojo · 5-6 naranja · 6-7 amarillo · 7-8 verde · 8 o más azul. Dimensiones 0-100: < 30 · < 45 · < 58 · < 70 · 70 o más.
