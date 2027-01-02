// Iconos de línea de la app (mismo trazo que la barra de abajo), en lugar de emojis.
// Uso: <Icono n="trofeo" />, tamaño con `t` (por defecto 1em, sigue al texto), color = el del texto.

// Trazos de cada icono en una cuadrícula de 24×24.
const TRAZOS = {
  balon: "M12 3a9 9 0 1 0 0 18a9 9 0 1 0 0-18M12 7.5l4 2.9l-1.5 4.6h-5L8 10.4z",
  carrito: "M6 6h15l-1.6 8H7.4zM6 6L5.2 3H3M9 20h.01M18 20h.01",
  cartera: "M4 8h15a1 1 0 0 1 1 1v10a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1zM4 8l11-4v4M16 14h2",
  trofeo: "M8 4h8v5a4 4 0 0 1-8 0zM8 6H5a3 3 0 0 0 3 4.5M16 6h3a3 3 0 0 1-3 4.5M12 13v4M9 20h6M10 17h4v3h-4z",
  campana: "M6 16v-5a6 6 0 0 1 12 0v5l2 2H4zM10 20.5a2 2 0 0 0 4 0",
  fichaje: "M9 11a4 4 0 1 0 0-8a4 4 0 0 0 0 8zM3 21v-1a6 6 0 0 1 12 0v1M19 8v6M16 11h6",
  rayo: "M13 3L5 14h6l-1 7l8-11h-6z",
  billete: "M3 7h18v10H3zM12 10a2 2 0 1 0 0 4a2 2 0 0 0 0-4M6.5 10v4M17.5 10v4",
  traspaso: "M4 8h15l-3-3M20 16H5l3 3",
  cesion: "M20 11a8 8 0 0 0-14.5-4.5L4 8M4 4v4h4M4 13a8 8 0 0 0 14.5 4.5L20 16M20 20v-4h-4",
  urna: "M4 13h16v7H4zM8 13V5h8v8M10.5 9h3",
  candado: "M6 11h12v9H6zM8.5 11V8a3.5 3.5 0 0 1 7 0v3",
  salida: "M14 4h4a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2h-4M10 16l-4-4l4-4M6 12h10",
  bandera: "M5 21V4M5 4h11l-2 4l2 4H5",
  megafono: "M4 10v4h3l7 4V6l-7 4zM18 9a4 4 0 0 1 0 6",
  reloj: "M12 3a9 9 0 1 0 0 18a9 9 0 1 0 0-18M12 7v5l3 2",
  escudo: "M12 3l8 3v6c0 5-3.5 8-8 9c-4.5-1-8-4-8-9V6z",
  etiqueta: "M3 12V4h8l10 10l-8 8zM7.5 7.5h.01",
  calendario: "M4 6h16v14H4zM4 10h16M8 3v4M16 3v4",
  porteria: "M3 19V6h18v13M3 6l3 3h12l3-3M6 9v10M18 9v10M12 16a1.5 1.5 0 1 0 0 .01",
  guante: "M7 21v-3l-3-5a1.5 1.5 0 0 1 2.5-1.6L8 13V5.5a1.5 1.5 0 0 1 3 0V4.5a1.5 1.5 0 0 1 3 0v1a1.5 1.5 0 0 1 3 0V8a1.5 1.5 0 0 1 3 0v7l-2 3v3zM7 18h11M11 5.5V11M14 5.5V11M17 8v3",
  pase: "M4 18c4-9 10-11 16-11M15 3l5 4l-4 5",
  estrella: "M12 3.5l2.6 5.3l5.9.9l-4.3 4.1l1 5.8l-5.2-2.7l-5.2 2.7l1-5.8l-4.3-4.1l5.9-.9z",
  check: "M5 12l5 5L20 7",
  cruz: "M6 6l12 12M18 6L6 18",
  lesion: "M10 4h4v6h6v4h-6v6h-4v-6H4v-4h6z",
  duda: "M9 9.5a3 3 0 1 1 4.5 2.6c-1 .6-1.5 1.2-1.5 2.4M12 18h.01",
  bajada: "M3 7l6 6l4-4l8 8M21 11v6h-6",
  arriba: "M12 20V4M5 11l7-7l7 7",
  abajo: "M12 4v16M5 13l7 7l7-7",
  punto: "M12 11a1 1 0 1 0 0 2a1 1 0 0 0 0-2",
  descarga: "M12 3v12m0 0-4-4m4 4 4-4M7 21h10a2 2 0 0 0 2-2v-2M5 17v2a2 2 0 0 0 2 2",
};

// Un icono por su nombre; si el nombre no existe pinta un punto.
// Trazo SVG de un icono (para dibujarlo fuera de React, p. ej. en la imagen de la crónica).
export const trazoIcono = n => TRAZOS[n];

export function Icono({ n, t = "1em", className = "", titulo }) {
  return (
    <svg className={`icono ${className}`} viewBox="0 0 24 24" width={t} height={t} fill="none" stroke="currentColor" strokeWidth="1.8"
      strokeLinecap="round" strokeLinejoin="round" role={titulo ? "img" : undefined} aria-label={titulo} aria-hidden={titulo ? undefined : "true"}>
      <path d={TRAZOS[n] || TRAZOS.punto} />
    </svg>
  );
}
