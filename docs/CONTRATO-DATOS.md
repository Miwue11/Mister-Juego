# Datos que el juego lee de Mister

La Liguilla no habla con Mister: lee lo que ya copia el repo **Miwue11/Mister** (solo lectura de Mister) en el
mismo proyecto de Firebase. Si ese repo cambia el formato de estos documentos, el juego se rompe. Antes de
tocarlos allí, revisa esta lista (y la comprobación `comprobarContrato` de `sync/arbitro/base.mjs`, que avisa
en el registro del árbitro si algo no encaja).

| Documento | Lo escribe | Campos que usa el juego |
|---|---|---|
| `pool/actual` | sync de Mister (cada 3 h) | cabecera: `fecha` (ms) y `fuente` (`mister` o `futbolfantasy` si Mister no respondió y solo se movió el valor). `jugadores[]`: `id` (texto), `n` nombre, `pos` 1 PT · 2 DF · 3 MC · 4 DL, `v` valor en €, `vp` valor anterior (flecha de subida o bajada), `eq` id del equipo, `les` texto de la lesión o `null`, `pts`, `avg` media, `r` racha: lista de hasta 5 notas (`null` si no jugó), `f` URL de la foto de Mister o `null` (solo se acepta del CDN de Mister), `esc` URL del escudo o `null` |
| `jornada/actual` | sync de Mister | `numero`, `partidos[]` (como en `jornadas/{n}`) |
| `jornadas/{n}` | sync de Mister | `partidos[]`: `ts` inicio (ms), `estado` `fixture`/`live`/`played`, `local`, `visitante` (ids de equipo), `jugadores{ equipo: [ { id, pts, jugado, vivo, pos } ] }` |
| `fichas/m{id}` | sync de Mister | historial de puntos y valor de un jugador (solo se enseña): `jornadas[]` `{n, pts, jugo, rival}`, `valores[]` `{f, v}`, `proximo`, `edad`, `altura`, `lesion`, `partidos`, `goles`, `tarjetas`, `sync` (ms). Se rehace si tiene más de 12 h |
| `fichasPedidas/{id}` | el juego | `{ ts }`: lo crea el juego al abrir un jugador sin ficha; el repo Mister la hace en su siguiente pasada (≤ 5 min) y borra la petición |
| `fotos/actual` | árbitro del juego (`sync/notas.mjs`) | `jugadores{ idMister: URL }` de FutbolFantasy; si falta o falla, se usa `f` del pool |
| `notas/j{n}` | árbitro del juego (`sync/notas.mjs`) | notas de cronistas y SofaScore por jugador |

El árbitro lleva además `pool/registro` (no lo escribe Mister): fichajes recientes (pueden salir al mercado 30 días
valgan lo que valgan) y jugadores que faltan de la lista (a las 48 h salen de las plantillas y se paga su valor).

Datos de prueba anónimos con esta forma: `sync/seguridad/datos-prueba.mjs` (los usa `contrato.test.mjs`).

Los ids de jugador van siempre como **texto** (`"14379"`), también en alineaciones y fichajes.

Las reglas de la base de datos (`firestore.rules`) viven solo en este repo; se publican con el workflow
«Seguridad» (modo publicar) después de pasar todas las pruebas.
