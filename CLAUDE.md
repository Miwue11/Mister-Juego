# La Liguilla — contexto para Claude

Juego fantasy de LaLiga entre amigos. Responde en español, conciso y apto para móvil.

## Repos y despliegue
- Juego: `Miwue11/Mister-Juego` (este repo). Web: https://miwue11.github.io/Mister-Juego/
- App de cláusulas: `Miwue11/Mister` (lee Mister y escribe `jornada/actual`, `jornadas/{n}`). Comparten Firebase `clausulas-mister`.
- Stack: Vite + React 18, Firebase 11 (Firestore, auth anónima), GitHub Pages.
- Publicar: push a `main` → workflow «Publicar el juego» (pruebas + build). Confirmar siempre que termina en success.
- Árbitro: `arbitro.yml` (cada ~10–20 min): mercado, jornadas, notas, avisos.
- Diagnósticos (solo lectura): `diag-mercado.yml` y `diag-puntos.yml` (input `liga`, o `jornada` para repasar una ya cerrada en todas las ligas); en Mister, `sync-jornada.yml` con `diag=1`.
- Lanzar workflows: `gh api -X POST repos/<repo>/actions/workflows/<f>.yml/dispatches -f ref=main -f 'inputs[x]=y'`.

## Estructura (reglas de código)
- Funciones atómicas (una cosa cada una), un módulo por responsabilidad, comentario inicial en cada archivo.
- `src/sections/<sección>/`, `src/components/`, `src/hooks/`, `src/state/`, `src/services/acciones/`, `src/lib/` (puro), `shared/reglas/` (reglas de juego compartidas con el árbitro y las pruebas), `sync/` (árbitro y notas).
- Todo lo visible en React; nada de DOM a mano. Nombres y comentarios en español.
- Diseño: ver `DESIGN.md` (Saira Semi Condensed para números/títulos, radios 12/8, sin sombras, iconos de `Iconos.jsx`, sin emojis).

## Comprobaciones locales (no hay npm ni red)
- `node --test sync/seguridad/juego.test.mjs`
- `node scripts/comprobar-diseno.mjs [--lista]` (reglas de DESIGN.md; falla si hay más casos que en `scripts/diseno-base.json`)
- `node --check <archivo.mjs>`
- La build real solo la hace CI: un import mal nombrado solo falla allí.

## Seguridad (obligatorio)
- Nunca pedir ni manejar la cookie de Mister, x-auth, el JSON de la cuenta de servicio ni la clave del keystore.
- Repos y logs de Actions son públicos: nada de tokens, nombres de miembros ni dinero en logs.
- Mister es solo lectura. No publicar capturas con datos reales.
