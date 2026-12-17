// Datos de navegación (sin React): secciones de la barra de abajo y del menú «Más», sus iconos y sus títulos.

// Trazos de los iconos de la barra de abajo (cuadrícula 24×24).
export const I = {
  inicio: "M3 11l9-7 9 7v9a1 1 0 0 1-1 1h-5v-6h-6v6H4a1 1 0 0 1-1-1v-9Z",
  mercado: "M3 7h18l-2 12H5L3 7Zm4 0a5 5 0 0 1 10 0",
  equipo: "M12 3l7 3v5c0 5-3 8-7 10-4-2-7-5-7-10V6l7-3Z",
  tabla: "M8 21h8M12 17v4M7 4h10v5a5 5 0 0 1-10 0V4ZM7 6H4v2a3 3 0 0 0 3 3M17 6h3v2a3 3 0 0 1-3 3",
  jugadores: "M10 10a4 4 0 1 0 0-8 4 4 0 0 0 0 8Zm-7 11a7 7 0 0 1 14 0M21 21l-3-3m1-4a3 3 0 1 1-6 0 3 3 0 0 1 6 0",
  mas: "M5 12h.01M12 12h.01M19 12h.01"
};

// La sección Jornada se abre desde Clasificación: en las barras se marca Clasificación.
export const seccionDe = tab => (tab === "jornada" ? "tabla" : tab);

export const PRINCIPALES = [["inicio", "Inicio"], ["mercado", "Mercado"], ["equipo", "Equipo"], ["tabla", "Clasificación"], ["jugadores", "Jugadores"]];
// En la barra de abajo caben 6 botones: «Clasificación» se acorta (en la cabecera y el menú lateral va entera).
export const ETIQUETA_BARRA = { tabla: "Tabla" };
export const MAS = [["ligas", "Mis ligas"], ["muro", "Tablón"], ["votos", "Votos"], ["liga", "Liga"]];
// Título de cada sección en la barra superior.
const TITULOS = { ...Object.fromEntries([...PRINCIPALES, ...MAS]), equipo: "Mi equipo", jornada: "Jornada" };
export const tituloDe = tab => TITULOS[tab] || "La Liguilla";

// Trazos de los iconos del menú «Más» y del menú lateral.
export const IM = {
  ligas: "M8 7h12M8 12h12M8 17h12M4 7h.01M4 12h.01M4 17h.01",
  muro: "M4 5h16v11H8l-4 4V5Zm4 4h8m-8 3h5",
  votos: "M9 11l3 3 8-8M20 12v7a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V5a1 1 0 0 1 1-1h11",
  liga: "M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6Zm7.4-3a7.4 7.4 0 0 0-.1-1.2l2-1.6-2-3.4-2.4 1a7 7 0 0 0-2-1.2L14.5 3h-5l-.4 2.6a7 7 0 0 0-2 1.2l-2.4-1-2 3.4 2 1.6a7.4 7.4 0 0 0 0 2.4l-2 1.6 2 3.4 2.4-1a7 7 0 0 0 2 1.2l.4 2.6h5l.4-2.6a7 7 0 0 0 2-1.2l2.4 1 2-3.4-2-1.6c.1-.4.1-.8.1-1.2Z"
};
