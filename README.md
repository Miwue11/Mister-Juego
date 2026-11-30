# Cantal League

Liga propia con las mecánicas de Mister: mercado que cierra a las 17:00, pujas secretas, cláusulas con subidas exponenciales, cesiones, capitán, banquillo, premios por jornada y votaciones.

- `shared/reglas.js`: todas las reglas (las usan la app y el árbitro).
- `sync/arbitro.mjs`: el árbitro automático (GitHub Actions cada 10 min).
- `src/`: la app (Vite + React), publicada en GitHub Pages.

Los jugadores y los puntos salen de la app de cláusulas (`pool/actual` y `jornadas/{n}` en Firebase), que es la única que lee Mister.

Secreto necesario en este repo: `FIREBASE_SERVICE_ACCOUNT`.
