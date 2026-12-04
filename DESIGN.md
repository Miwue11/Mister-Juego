# DESIGN.md — La Liguilla

Léelo antes de tocar cualquier pantalla. La app imita la claridad de Mister, con su propia tipografía y
paletas. Los estilos comunes viven en `src/styles/estilo.css` y los tokens en `src/styles/base.css`.

## Tipografía
- **Inter** para todo el texto: nombres, etiquetas, frases.
- **Saira Semi Condensed** (`var(--num)`) solo para cifras y títulos: precios, saldo, marcadores, puntos,
  horas, número de jornada y el título de la cabecera.
- Tamaños: 28 / 20 / 17 / 15 / 13 / 11 px. El cuerpo va a 14–15 px y nunca baja de 11.
- Nombres de futbolistas siempre con `nombreCorto()` («I. Romero», como Mister), en una línea con «…».

## Color
- Fondo oscuro. El color de la paleta (`--accent`) solo marca lo activo o lo que se toca: la pestaña
  elegida, el botón principal, el saldo y lo que está en juego.
- Paletas: Blanco (por defecto), Oliva, Neón y Azul (`src/lib/theme.js`, `paletas.css`).
- Colores fijos en todas las paletas:
  - Puntos: negativos `--p-neg` rojo, 0–1 `--p-mal` naranja, 2–4 `--p-med` amarillo, 5–9 `--p-bien` verde,
    10+ `--p-top` azul; «–» gris si no jugó.
  - Subidas de precio, gol y entrada al campo en verde; bajadas, gol en propia puerta, penalti fallado y
    salida en rojo; asistencia en azul claro.

## Forma
- Dos radios: 12 px para tarjetas y hojas, 8 px para botones, campos y etiquetas. Sin sombras.
- Pestañas (`.seg`) y tira de jornadas subrayadas, sin cajas.
- Listas en filas planas separadas por una línea fina; nada de una tarjeta por elemento.
- Iconos de línea de `src/components/Iconos.jsx`. Nunca emojis.

## Patrones de Mister que se copian
- Mercado: encima de cada jugador «Vendedor, finaliza en 1d 14h»; tarjeta con columna escudo / puesto /
  puntos, foto, nombre grande, valor con flecha, media con racha y rival; botón de precio que abre la puja.
- Partido: escudos grandes enfrentados y marcador grande; en «Todos», el once por puestos y los suplentes
  aparte; un icono por gol, penalti o asistencia.
- Perfil de un miembro: pestañas Puntos (tira de jornadas con sus puntos) y Equipo.

## Textos
- Frases cortas en español, sin exclamaciones, sin «·» en botones ni títulos.
- No explicar reglas en cada pantalla: las reglas van en «Reglas». Solo se avisa de lo que importa
  (saldo negativo, borrar, abandonar).
- Vacíos en una línea que diga qué hay o qué hacer.

## Antes de dar por buena una pantalla
- Que el nombre del jugador se lea entero a 380 px de ancho.
- Que no aparezca ninguna de las señales de IA de arriba: emojis, sombras, notas largas, todo centrado.
