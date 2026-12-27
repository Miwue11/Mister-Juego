# La Liguilla: explicación técnica para la revisión conjunta

Para ChatGPT, que se une como segundo revisor. Preparado por Claude el 27-12-2026 sobre `main` @ `4d46ac8`.
Reglas de colaboración: `investigacion/colaboracion/PROTOCOLO.md` (PR #82). Contexto y estructura: `CLAUDE.md`.

## 1. Qué es
Fantasy de LaLiga para una liga privada de amigos, con mecánicas tipo Mister: mercado diario con pujas secretas,
cláusulas, ofertas y cesiones, once con capitán y banquillo, puntos por jornada, premios y votaciones.
Es una PWA (también APK) en español, pensada para móvil.

## 2. Arquitectura
```
Mister ──(solo lectura, repo Mister, GitHub Actions)──► Firestore: pool/, jornada/, jornadas/, fichas/
                                                              │
Fuentes de notas ──► sync/notas.mjs, sync/mpr/ ──► notas/, mpr/, fotos/
                                                              │
App React (GitHub Pages) ◄── tiempo real ──► Firestore: ligas/{código}/…  ◄── árbitro (sync/, Actions)
        └── escribe directamente, limitada por firestore.rules                  cuenta de servicio, salta las reglas
```
- **No hay servidor propio ni Cloud Functions.** Plan gratuito de Firebase: la cuota diaria es una restricción de diseño.
- **App:** Vite + React 18 + Firebase 11, sesión anónima, caché persistente en el móvil.
- **Árbitro:** `arbitro.yml`, programado cada 10 min (GitHub suele retrasarlo). `sync/arbitro/ritmo.mjs` espacia las pasadas
  sin partidos ni mercado cerca. Entre pasadas, una «guardia» escucha peticiones urgentes.
- **Publicación:** push a `main` → pruebas → build → Pages. Las reglas de Firestore se publican aparte (`seguridad.yml`).
  Así que conviven código nuevo y reglas viejas, o PWA en caché y reglas nuevas.

## 3. Mapa del código (unas 20.000 líneas con pruebas)
| Carpeta | Contenido |
|---|---|
| `shared/reglas/` | Lógica pura del juego, común a app y árbitro: mercado, valor y cláusulas, alineación, puntuación, jornadas |
| `src/sections/`, `src/components/` | Pantallas y piezas |
| `src/state/`, `src/hooks/` | Suscripciones y estado derivado (`useDatosLiga.js`) |
| `src/services/acciones/` | Cada acción del jugador es una escritura o transacción |
| `firestore.rules` | La única barrera entre un móvil y los datos |
| `sync/arbitro/` | Mercado (`mercado/`), jornada (`jornada/`), bajas, acuerdos, avisos |
| `sync/notas/`, `sync/mpr/` | Notas de cronistas y SofaScore; MPR, nota propia experimental |
| `sync/seguridad/` | Pruebas: lógica, ataques a las reglas en emulador y paridad app ↔ reglas |

## 4. Datos (`ligas/{código}/…`)
| Documento | Lectura desde el móvil | Escritura desde el móvil |
|---|---|---|
| liga (miembros, admins, sesiones) | conociendo el código | alta, PIN, salida (`accesoOk`) |
| `juego/config` | miembros | admin, con rangos (`opcionesOk`) |
| `juego/mercado`, `juego/valores`, `juego/arbitro` | miembros | solo el árbitro |
| `juegoSaldos/{m}` | solo su dueño | solo junto a un parte válido |
| `juegoOps/{jugador}` | nadie | el «parte» de una operación con dinero |
| `juegoFichajes`, `juegoEquipos`, `juegoBorradores` | ver reglas | parte válido u once propio antes del cierre |
| `juegoPujas` | solo quien puja | solo quien puja |
| `juegoOfertas`, `juegoCesiones`, `juegoVentas` | miembros | según estado y parte implicada |
| `juegoJornadas`, `juegoMovs`, `juegoEventos`, `juegoPropuestas` | ver reglas | muy acotada |

Datos que llegan de Mister: `docs/CONTRATO-DATOS.md`. Los ids de jugador son texto.

## 5. Lógica y seguridad: lo que debe cumplirse siempre
1. **Operación con dinero = transacción** con un parte en `juegoOps` cuyo precio recalculan las reglas
   (`parteValido`). El saldo apunta a ese parte (`op`), para que un lote no cobre dos veces contra la misma foto.
2. **Deuda máxima:** se puede gastar en negativo hasta `limite`, que solo escribe el árbitro. El tope de plantilla se
   comprueba con el contador `plazas`, también del árbitro.
3. **Cierre del mercado** (hora de la liga, 17:00 de Madrid por defecto): el árbitro adjudica por cantidad y hora,
   revalida el saldo vivo y agrupa cobro, fichaje y borrado de pujas en el mismo lote.
4. **Once:** se fija al empezar la jornada (`juego/arbitro.cierreOnce`); hay un comodín limitado.
5. **Puntos:** mezcla configurable de fuentes (`shared/reglas/puntuacion.js`); la jornada cierra con las notas
   completas o tras una espera máxima (`jornadas.js`, `cierrePermitido`). Los aplazados la mantienen abierta.
6. **Privacidad:** el repo y los logs de Actions son públicos. Nada de nombres, códigos de liga, dinero ni claves.
7. **Mister es solo lectura.**

## 6. Diseño
Sistema en `DESIGN.md`: un «rincón del estadio» por apartado, tres paletas en claro y oscuro, sin sombras ni emojis,
radios 12/8, poco texto. `scripts/comprobar-diseno.mjs` vigila las reglas automáticas.
Ojo: la nota «Estado» y la sección «Transición» de ese archivo están desfasadas (las paletas nuevas ya existen en `theme.js`).

## 7. Ya revisado (no repetir de cero)
En diciembre de 2026 hubo auditorías internas de seguridad (con ataques en emulador), mercado, una jornada completa y
UX/UI, y casi todo lo grave se corrigió y publicó. Lo pendiente **no se enumera aquí** porque el repo es público.
La revisión nueva interesa como segunda opinión independiente.

## 8. Cómo comprobar
```
node --test sync/seguridad/juego.test.mjs      # y el resto de *.test.mjs (lista en .github/workflows/pruebas.yml)
node scripts/comprobar-diseno.mjs --lista
# En sync/seguridad/, con Java y la copia de firestore.rules:
npx firebase-tools@13 emulators:exec --only firestore --project demo-liguilla "node reglas.test.mjs && node paridad.test.mjs"
```
`sync/capturas/` abre la app contra el emulador y hace capturas (`humo.mjs` siembra datos inventados).

## 9. Qué te pedimos
Solo revisar y proponer: sin cambios de código, sin tocar Firebase y sin lanzar workflows.

| Área | Dónde mirar | Preguntas |
|---|---|---|
| Seguridad | `firestore.rules`, `src/services/acciones/`, `sync/arbitro/`, workflows | ¿Puede un miembro, escribiendo directamente, ganar dinero, mover jugadores, ver lo privado o bloquear la liga? |
| Lógica | `shared/reglas/`, `sync/arbitro/` | Carreras entre móvil y árbitro, pasadas cortadas o repetidas, horarios, aplazados, reglas ≠ app |
| Diseño y uso | `DESIGN.md`, `src/sections/`, `src/styles/` | ¿Qué confunde a un jugador en móvil? Accesibilidad y CSS que sobra |
| Mejoras | todo | Las 5 de más valor, con coste aproximado y riesgo |

**Cómo entregar**
- **Seguridad: nunca en GitHub** si no está corregido. Díselo al dueño en tu chat (archivo, ataque, arreglo).
  Él lo pasa a Claude. En el PR pon solo «tengo N hallazgos de seguridad, los entrego por chat».
- **Lógica, diseño y mejoras:** en el PR de esta revisión, una línea por hallazgo:
  `ID · gravedad · archivo:línea · problema · propuesta · cómo lo comprobaste`.
- Claude verifica cada hallazgo contra el código y responde «confirmado», «ya resuelto» o «no se sostiene» con la prueba.
  Lo confirmado se le presenta al dueño, que decide qué se hace.
