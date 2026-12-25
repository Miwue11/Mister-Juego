# DESIGN.md — La Liguilla

Léelo antes de tocar cualquier pantalla. Identidad: **«El club bajo la lluvia»**. La Liguilla es un club de
fútbol de barrio una tarde de lluvia en Inglaterra: césped, ladrillo, pizarra, marcador, cuero y madera,
en tostados, cobres y verdes. Cada apartado es un rincón del estadio y se reconoce sin leer su nombre.

Maqueta de referencia: https://claude.ai/artifact/BXJk4zxF2RTVkJ2EDhYkrE

> Estado (fase 3, diciembre 2026): este documento describe el sistema nuevo. El código todavía usa las
> paletas antiguas (Blanco, Oliva, Neón, Azul). Al implantar la paleta H se borran esas paletas y todo el
> CSS que solo existía para ellas (ver «Transición» al final).

## 1. Principios
1. **Reconocer, no recordar.** Cada apartado tiene su material, su escudo y su pieza propia. Si se tapan
   los textos, se sigue sabiendo dónde estás.
2. **Un color, un significado.** El acento (cobre) es «se puede tocar» o «es tuyo». El verde es «sube».
   El rojo es «baja» o error. El oro es dinero. El color del apartado solo dice «estás aquí».
3. **Todo plano.** Sin degradados, brillos, resplandores, grano ni sombras con desenfoque. La profundidad
   sale de las capas de color y de los bordes.
4. **Poco texto.** Cabeceras con un dato vivo, nunca con una frase de ayuda. Las reglas van en «Reglas».
5. **Familiar.** La navegación no cambia: barra abajo en móvil, menú lateral en portátil, «Más» con
   Mis ligas, Tablón, Votos y Liga.

## 2. Color

### Paletas
Tres paletas del mismo sistema, cada una con claro y oscuro. **N «Noche de estadio»** es la de serie (medianoche y cobre
en oscuro, azul Prusia y mandarina en claro; en `paletas.css`); **H «Tarde de lluvia»** (base verde) son los tokens base de
`tema.css`; **I «Cuero y hierba mojada»** (base tostada) es la otra alternativa. Se elige en Liga → Tema.
N claro: bg #e9ecef, panel #f7f8f9, ink #0f1b29, accent #b8541c, banda #12283d con luz #ef8a4a. N oscuro: bg #0c1218,
panel #141c25, ink #ecebe6, accent #d9824a (texto #1a0c04 encima), banda #0d1f2d. Inicio toma la banda de la paleta
con su luz; el resto de apartados conserva su material.
Los nombres de token son los que ya usa el código, para no tocar componentes.

| Token | Uso | H oscuro | H claro | I oscuro | I claro |
|---|---|---|---|---|---|
| `--bg` | fondo | #0f1913 | #e4e3cc | #1a130e | #e9dcc4 |
| `--panel` | tarjeta | #16241b | #f3f2e2 | #251b14 | #f6eddb |
| `--panel2` | botón secundario, chip | #1e3126 | #d6d8bd | #30241b | #ddd0b2 |
| `--sunk` | hundido: buscador, selector | #0b140e | #d6d8bd | #140e0a | #ddd0b2 |
| `--sheet` | hojas y menú | #1e3126 | #f3f2e2 | #30241b | #f6eddb |
| `--line` | separadores | #2f4636 | #bec19e | #473629 | #c7b592 |
| `--ctl` | borde de control (≥3:1) | #7b947f | #6f775a | #97795b | #7d6845 |
| `--ink` | texto | #ece4d0 | #1a2314 | #f0e4d0 | #261a10 |
| `--mut` | texto secundario | #b1b9a5 | #4a5540 | #bfae94 | #5a4931 |
| `--accent` | acción, activo, lo tuyo | #e08d56 | #a24a22 | #e29a5c | #9a4220 |
| `--on-accent` | texto sobre acento | #2a0f04 | #ffffff | #2a0f04 | #ffffff |
| `--ok` | sube, gol, entra | #8fca7c | #2f5a2a | #92c87e | #2f5a2a |
| `--bad` | baja, error, sale | #ff8a84 | #a8261c | #ff8a84 | #a8261c |
| `--gold` | dinero destacado | #dcb468 | #6f4d08 | #dcb468 | #6f4d08 |
| `--band` | barra de abajo y menú lateral | #132a1b | #1d3a24 | #2b1a10 | #3a2416 |
| `--band-mut` | iconos inactivos en la barra | #b9b8a2 | #b9b8a2 | #c4ae94 | #c4ae94 |

Fijos en todas: `--tiza` #f2ead6 (texto sobre bandas y cal del campo), `--tiza-mut` #d2cbb6 (dato sobre
bandas), `--carbon` #1a1008 (icono o cifra sobre colores claros). `--accent-soft`, `--live` y `--scrim` se
derivan con `color-mix()` en `tema.css`; `--live` es `--bad`.

### Apartados
Cada apartado pone `data-seccion` en el contenedor de la app y toma dos tokens. Son iguales en todas las
paletas y modos porque siempre van sobre banda oscura.

| Apartado | Rincón del estadio | `--sec-banda` | Material | `--sec-luz` |
|---|---|---|---|---|
| Inicio | Césped del club | #22472a | franjas verticales #275030 | #e38a45 cobre |
| Mercado | Taquilla | #6a2d1d | ladrillo, junta #7a3725 | #d6b04f latón |
| Equipo | Pizarra del vestuario | #1e2a25 | trazos de tiza al 6 % | #8fc77c hierba |
| Clasificación y Jornada | Marcador del fondo | #1c2a36 | lamas horizontales #253748 | #8db4cc lluvia |
| Jugadores | Cuero de los cromos | #55361c | punteado #5f3e22 y costura | #da8f85 ladrillo rosa |
| Más (Mis ligas, Tablón, Votos, Liga) | Secretaría | #3a3127 | tablas verticales #463b2f | #c2b6a0 piedra |

El color de apartado (`--sec-luz`) **solo** va en: el escudo del apartado, la línea de 3 px bajo la
cabecera y el fondo del botón activo de la barra. Nunca en texto, cifras, puntos ni botones.
Sobre todas las cabeceras va la lluvia: rayas diagonales de 1 px en tiza al 10 % y gotas de 1,5 px al 22 %,
que caen en bucle (0,9 s) y se quedan quietas con «reducir movimiento».
En la portada la lluvia cae en dos capas (lejana y cercana, `.hero-lluvia`), por detrás del texto y por delante de la grada.

### Colores fijos con significado (todas las paletas)
- Puntos: negativos `--p-neg` #e5534b, 0–1 `--p-mal` #f0883e, 2–4 `--p-med` #e3b341, 5–9 `--p-bien`
  #57ab5a, 10+ `--p-top` #539bf5; «–» gris si no jugó. **La cifra va en `--carbon`**, nunca en blanco.
- Podio (bases y medallas de las filas): oro #d6b04f, plata #c2b6a0, bronce #c98a5a, con cifra en `--carbon`.
- `--accent` es para actuar y para lo elegido: el filtro activo va con borde, sin relleno. El dinero que te queda en
  positivo, en `--ok`.
- Subidas de precio, gol y entrada en `--ok`; bajadas, gol en propia, penalti fallado y salida en `--bad`;
  asistencia en `--p-top`.

### Contraste (medido, WCAG)
- Texto y texto secundario ≥ 4,5:1 sobre `--bg`, `--panel` y `--panel2` en las cuatro combinaciones (el
  más justo: `--mut` sobre `--panel2` en H claro, 5,4).
- `--accent` como texto solo sobre `--panel` o `--bg` (en claro baja de 4,5 sobre `--panel2`).
- `--tiza` sobre cualquier `--sec-banda` ≥ 8,7; `--tiza-mut` ≥ 6,4; `--carbon` sobre `--sec-luz` ≥ 7.
- Bordes de control (`--ctl`) y `--sec-luz` sobre `--band` ≥ 3:1.

## 3. Tipografía
- **Saira Semi Condensed** (`--num`) para cifras y títulos: título de cabecera (24–26 px, mayúsculas,
  +0,02 em), precios, saldo, puntos, marcadores, horas y número de jornada.
- **Inter** (`--font`) para todo lo demás.
- Escala: 28 / 20 / 17 / 15 / 13 / 11 px. Cuerpo 14–15 px; nunca menos de 11 px. Cifras tabulares.
- Nombres de futbolistas siempre con `nombreCorto()` («I. Romero»), en una línea con «…».
- Etiquetas en minúscula inicial; mayúsculas solo en el título de la cabecera y en el puesto (DEL, MED…).

## 4. Iconos y escudos
- Iconos de línea de `src/components/Iconos.jsx`, 24 × 24, trazo 2, puntas redondas. Nunca emojis.
- Iconos de apartado: Inicio banderín de córner, Mercado entrada, Equipo pizarra con campo, Clasificación
  marcador, Jugadores camiseta, Más carpeta con pinza (la secretaría).
- **Escudo de apartado**: silueta de escudo rellena de `--sec-banda`, contorno de 2 px en `--tiza`, icono
  del apartado en `--sec-luz`. Va en la cabecera (40 × 44) y en los vacíos (en gris).
- **Escudo de la app: «El foco mira».** El poste de la torre de focos y la línea del suelo forman la L en
  tiza; la cabeza, girada 20°, alumbra el balón con lámparas de cobre sobre verde césped. Tres dibujos por
  ancho: completo (desde 56 px, seis lámparas y haz), reducido (24 a 55 px, cuatro lámparas) y mínimo
  (menos de 24 px, una). El icono de la app es el completo sin la silueta del escudo
  (`scripts/iconos-app.cjs` genera los PNG). Aire libre: un sexto del ancho. No girar, estirar, recolorear
  ni sombrear.

## 5. Forma y superficies
- Dos radios: **12 px** tarjetas y hojas; **8 px** botones, campos, etiquetas y placas. 50 % solo en
  círculos. Sin sombras.
- Tres capas: fondo, tarjeta (`--panel`), hundido (`--sunk`). Las hojas y el menú usan `--sheet` sobre
  `--scrim`.
- Listas en filas planas con línea fina; una tarjeta por elemento solo donde la pieza propia lo pide
  (entradas del Mercado, filas de Clasificación).
- Pestañas (`.tabs`) y tira de jornadas subrayadas con 3 px de `--accent`, sin cajas.

## 6. Componentes
- **Cabecera** (`Cabecera.jsx`): banda del apartado con su material y la lluvia, escudo, título en
  `--num` y debajo un **dato vivo** en `--tiza-mut`: Inicio, nombre de la liga; Mercado, «Cierra hoy a las
  17:00»; Equipo, «El once cierra en 1 d 5 h» o «Jornada 16 en juego»; Clasificación y Jornada, «Jornada 15 de 38»; Jugadores, cuántos hay;
  Más, lo que contiene. A la derecha, el motivo del apartado en SVG plano (tiza al 45 % y un toque de
  `--sec-luz`). Al bajar se pliega a una línea y el motivo desaparece.
- **Barra de abajo** (`Nav.jsx`): fondo `--band`, iconos y etiquetas en `--band-mut`. El activo lleva
  píldora de `--sec-luz` con el icono en `--carbon` y la etiqueta en `--tiza`. Seis botones, 44 px.
- **Menú lateral** (`Rail.jsx`, ≥ 1024 px): mismo fondo; el activo sin fondo, con filo
  izquierdo de 3 px en `--sec-luz`.
- **Botones**: principal `--accent` con `--on-accent`; secundario `--panel2` con borde `--ctl`;
  destructivo (abandonar, borrar, cerrar, reiniciar) con borde y texto `--bad` y su icono. Mínimo 44 px.
  **Confirmar** (`.btn.confirma`: pujar, vender, aceptar, ofrecer, pagar, guardar) en verde claro `--si` y
  **rechazar** (`.btn.rechaza`: rechazar, cancelar, retirar) en rojo claro `--no`, iguales en todas las paletas
  y en claro y oscuro. Al pulsarlos se ponen intensos (`--si-fuerte`, `--no-fuerte`); la respuesta que queda
  elegida (oferta de la liga, papeleta) sigue intensa y la otra se apaga. Abrir o navegar (Gestionar, Cláusula, Compartir) sigue en `--accent` o secundario.
- **Etiquetas**: 8 px de radio, borde de 1,5 px `--ctl`, texto en `--ink`. Puesto en `--num`.
- **Avisos**: tarjeta con borde de 1 px del color de su significado e icono; nunca solo color.
- **Vacíos**: una línea que diga qué hay o qué hacer y el escudo del apartado en gris.
- **Carga**: esqueletos con la forma real de la fila, en `--panel2`, sin brillo animado.

### Piezas propias de cada apartado
- **Mercado — la entrada.** Fila con matriz a la derecha separada por línea discontinua y dos muescas.
  Encima del nombre, «Vendedor, termina en 1 d 14 h»; puesto, nombre, flecha de valor y media. La matriz
  es el botón de puja: «Pujar» en `--accent` y el precio en `--num`. Con tu puja, la matriz entera va en
  `--accent` con «Tu puja». La barra de saldo (Saldo, Si ganas, Puja máx. en `--gold`) va fija encima de la
  barra de abajo, solo en Mercado.
  Antes de la lista, solo dos filas: el cierre con el botón de ofertas a su derecha, y los puestos con
  «Filtros», que abre una hoja con precio, vendedor y orden y dice cuántos filtros hay puestos.
  Hoja de puja: cifra entre − y + (100.000), barra con «Mínimo» y «Máximo», atajos y saldo tras la puja.
- **Equipo — la pizarra.** Campo con franjas horizontales duras (#2d5a30 y #336434), cal en tiza al 50 %
  y borde de 3 px. Cada jugador: foto con aro en `--tiza` y debajo una sola placa con su nombre
  (fondo `--carbon`) y sus puntos en la escala de color. Solo se marca lo que hay que mirar: ámbar si no jugó la
  última, lesión, duda o cruz si no sale de titular; si todo va bien, nada. Formación y Comodín como etiquetas encima; banquillo
  en una tarjeta debajo.
- **Clasificación — el marcador.** Fila con puesto (medalla para el podio), nombre, puntos que le
  faltan para el primero en negativo («−50», en `--mut`) y puntos de la jornada; a la derecha, una placa de marcador (fondo #1c2a36, cifra en `--tiza`, filo
  inferior `--sec-luz`) que admite 4 cifras. Tu fila con borde de 2 px `--accent` y etiqueta «Tú». El
  último, «Farolillo rojo» en `--bad`. En Jornada, un solo selector (Mi liga, Alineaciones, Todos)
  manda en todos los partidos, cada uno con su marcador en una línea; en «Puntos de cada uno», el total va en placa.
- **Jugadores — el cromo.** Fila de buscador con puntos, valor y estrella en columnas fijas y la racha bajo
  el nombre; en la ficha, cabecera tipo cromo con borde de
  costura discontinua y las cifras clave en `--num`.
- **Jugador — la ficha.** Puntos, media, partidos y goles en placas de marcador; valor y cláusula juntos debajo.
- **Votos — la papeleta.** Partida en dos: Sí (`--ok`) y No (`--bad`) con sus nombres y su botón; debajo, quién falta.
- **Crónica.** Completa solo al abrir el Tablón el día del cierre y en Temporada; en el resto, una línea que la abre.
- **Inicio — la placa de la jornada.** Tu puntuación en grande, tu puesto y los titulares que ya han
  puntuado; debajo, la general y el cierre del mercado.

## 7. Movimiento
- Rápido (150–220 ms) y solo cuando informa: al cambiar de apartado la banda de la cabecera cambia de
  material en un fundido de 150 ms; al pujar, la matriz pasa a «Tu puja» con un sello (escala 1,06 → 1);
  al actualizar puntos, la cifra cambia sin rebotes.
- Las hojas suben desde abajo en móvil (200 ms) y aparecen centradas en tablet y portátil.
- Nada de animaciones al cargar cada tarjeta. Todo se apaga con `prefers-reduced-motion`.

## 8. Tamaños de pantalla
- Móvil (≤ 430 px) es el diseño de partida. ≤ 360 px: menos margen y motivo de cabecera más pequeño.
- Tablet (≥ 768 px): contenido hasta 820 px, hojas centradas.
- Portátil (≥ 1024 px): menú lateral fijo, sin barra de abajo, dos columnas donde ya las hay; la cabecera
  del apartado ocupa la columna de contenido.

## 9. Accesibilidad
- Contrastes de la sección 2. Objetivos táctiles de 44 px. Foco visible de 3 px en `--accent`.
- Los controles que se dibujan más pequeños llevan su zona táctil invisible en `tactil.css`.
- Ventanas (hojas, ficha, tutorial) con `useVentana`: el foco entra, Tab no sale, Escape cierra solo la de arriba y el foco vuelve.
- Mientras carga no se enseña una cifra a cero ni un «no hay nada»: esqueleto o nada.
- Ningún dato se da solo por color: flecha en subidas y bajadas, icono en avisos, texto en el podio.
- Los motivos y materiales son decorativos (`aria-hidden`); el título de la cabecera es el `h1`.

## 10. Patrones de Mister que se mantienen
- Mercado: «Vendedor, finaliza en 1 d 14 h» encima de cada jugador; valor con flecha, media y rival;
  el precio abre la puja.
- Partido: escudos grandes enfrentados y marcador grande; en «Todos», el once por puestos y los suplentes
  aparte; un icono por gol, penalti o asistencia.
- Perfil de un miembro: pestañas Puntos (tira de jornadas con sus puntos) y Equipo.

## 11. Textos
- Frases cortas en español, sin exclamaciones, sin «·» en botones ni títulos.
- No explicar reglas en cada pantalla. Solo se avisa de lo que importa (saldo negativo, borrar, abandonar).
- Vacíos en una línea.

## 12. Antes de dar por buena una pantalla
- Que se reconozca el apartado tapando los textos.
- Que el nombre del jugador se lea entero a 380 px.
- Que `node scripts/comprobar-diseno.mjs` no sume casos: sin emojis, sin sombras, radios 12 y 8.
- Que se vea bien en H e I, en claro y en oscuro.

## Transición (se borra al terminar)
Orden de implantación, cada paso en su rama y su PR, con visto bueno antes de publicar:
1. **Tokens y limpieza.** Paletas H e I en `paletas.css`; `theme.js` con `PALETAS` = H e I y H de serie
   (una paleta guardada que ya no exista pasa a H). Se borran las paletas Blanco, Oliva, Neón y Azul, las
   34 reglas `html:root` de `tema.css` y `paletas.css`, los colores escritos a mano que dupliquen tokens,
   las sombras y los radios que no sean 12 u 8. `estadio.css` deja de redefinir `--num`.
2. **Marca y navegación.** Escudo e icono de la app, `data-seccion`, cabeceras con material y dato vivo,
   barra de abajo y menú lateral.
3. **Piezas propias.** Mercado (entrada y saldo), Equipo (pizarra), Clasificación y Jornada (marcador),
   Jugadores (cromo), Inicio (placa de la jornada).
4. **Repaso final** en H e I, claro y oscuro, móvil y portátil, y bajar los topes de `diseno-base.json`.
