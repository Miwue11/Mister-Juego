# Datos que el juego lee de la app de cláusulas

La Liguilla no habla con Mister: lee lo que ya copia la app de cláusulas (repo **Miwue11/Mister**) en el
mismo proyecto de Firebase. Si esa app cambia el formato de estos documentos, el juego se rompe. Antes de
tocarlos allí, revisa esta lista (y la comprobación `comprobarContrato` de `sync/arbitro/base.mjs`, que avisa
en el registro del árbitro si algo no encaja).

| Documento | Lo escribe | Campos que usa el juego |
|---|---|---|
| `pool/actual` | sync de Mister | `jugadores[]`: `id` (texto), `n` nombre, `pos` 1 PT · 2 DF · 3 MC · 4 DL, `v` valor en €, `eq` id del equipo, `les` lesionado, `pts`, `avg` media |
| `jornada/actual` | sync de Mister | `numero`, `partidos[]` (como en `jornadas/{n}`) |
| `jornadas/{n}` | sync de Mister | `partidos[]`: `ts` inicio (ms), `estado` `fixture`/`live`/`played`, `local`, `visitante` (ids de equipo), `jugadores{ equipo: [ { id, pts, jugado, vivo, pos } ] }` |
| `fichas/m{id}` | sync de Mister | historial de puntos y valor de un jugador (solo se enseña) |
| `notas/j{n}` | árbitro del juego (`sync/notas.mjs`) | notas de cronistas y SofaScore por jugador |

Los ids de jugador van siempre como **texto** (`"14379"`), también en alineaciones y fichajes.

Las reglas de la base de datos (`firestore.rules`) viven solo en este repo; se publican con el workflow
«Seguridad» (modo publicar) después de pasar todas las pruebas.
