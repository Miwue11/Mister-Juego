# AGENTS.md

Contexto del proyecto, estructura y comprobaciones: ver `CLAUDE.md`. Diseño: ver `DESIGN.md`.

## Code Review Rules

Responde en español, corto y solo con fallos concretos. Por orden de importancia:

1. **Dinero y `firestore.rules`.** Nada debe permitir a un miembro ganar saldo, mover jugadores o tocar
   datos de otro fuera de las reglas del juego, tampoco escribiendo directamente en la base de datos,
   con varias escrituras en un lote o con dos operaciones a la vez.
2. **Orden de despliegue.** El árbitro (`sync/`) se despliega al fusionar en `main`; las reglas se publican
   aparte. Señala los cambios que fallen con las reglas antiguas o con una app guardada en caché.
3. **Datos públicos.** El repositorio y los logs de Actions son públicos: ni claves, ni tokens, ni nombres
   de miembros, ni códigos de liga, ni dinero.
4. **Estructura.** Un módulo por responsabilidad y comentario inicial en cada archivo; nombres y
   comentarios en español. Las reglas que comparten app y árbitro van en `shared/reglas/`.
5. **Interfaz.** Lo que incumpla `DESIGN.md`.
