# Encargo para ChatGPT: revisión UX/UI de La Liguilla

**Tu papel:** eres una persona experta en UX/UI de aplicaciones móviles, en concreto de juegos fantasy de fútbol.
Revisa la app como la usaría alguien que juega con sus amigos: en el móvil, con prisa y antes de que cierre el mercado.
Sé exigente y concreto; prioriza lo que hace equivocarse, perderse o tardar.

## Material
- Capturas en esta carpeta, móvil de 390 px, en oscuro y claro, con **datos inventados** (nombres, fotos y escudos
  de relleno): `principal-*.png` (Inicio, Mercado, Equipo, Tabla, Jornada, Jugadores) y `mas-*.png`
  (Tablón, Votos, Liga, Mis ligas). Son solo la primera pantalla de cada sección.
- Código: `src/sections/`, `src/components/`, `src/styles/`. Sistema de diseño: `DESIGN.md`.
- Las hojas, la puja, la ficha del jugador y el alta no salen en las capturas: revísalas en el código.
  Si necesitas verlas, pide la captura por su nombre.

## Ya decidido por el dueño (no lo reabras salvo con un problema de uso demostrable)
Ambiente de fútbol bajo la lluvia, plano, sin degradados ni emojis; poco texto y sin notas de ayuda; barra inferior
de seis botones; Mercado con forma de entrada; Tabla con podio y distancia al líder en negativo; botones de confirmar
en verde y rechazar en rojo. En diciembre ya hubo una auditoría UX/UI y sus propuestas elegidas están aplicadas.

## Qué mirar
1. Flujos: pujar, cambiar el once, responder una oferta, pagar o subir una cláusula, entender los puntos.
2. Jerarquía y lectura de cada pantalla: qué se ve primero y qué sobra.
3. Navegación y nombres: ¿se encuentra cada cosa?
4. Accesibilidad: contraste, tamaño de toque, color como única señal, lector de pantalla.
5. Coherencia entre pantallas y con `DESIGN.md`.

## Cómo entregar
En este PR, como máximo 10 propuestas, de más a menos valor, cada una así:
`ID · gravedad · pantalla (archivo:línea) · Antes · Propuesta · cómo comprobarlo · esfuerzo`
«Antes» y «Propuesta» en una frase y sin tecnicismos. Si una cambia la distribución o la navegación, dilo y da pros y contras.
Solo revisar y proponer: sin cambios de código, sin crear ligas en la app publicada y sin lanzar workflows.
Claude contrasta cada propuesta con el código; decide el dueño.
