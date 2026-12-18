// Datos de navegación (sin React): secciones de la barra de abajo y del menú «Más», sus iconos y sus títulos.

// Trazos de los iconos de la barra de abajo (cuadrícula 24×24).
export const I = {
  inicio: "M6 3v18M6 4h12l-3 4 3 4H6",
  mercado: "M3 7h18v3a2 2 0 0 0 0 4v3H3v-3a2 2 0 0 0 0-4ZM15 7v10",
  equipo: "M3 5h18v14H3ZM12 5v14M12 9.5a2.5 2.5 0 1 0 0 5 2.5 2.5 0 0 0 0-5",
  tabla: "M3 4h18v12H3ZM9 20h6M12 16v4M7 8h3v4H7ZM14 8h3v4h-3Z",
  jugadores: "M8 3 3 6l2 4 3-1v11h8V9l3 1 2-4-5-3a4 4 0 0 1-8 0Z",
  mas: "M8 3h8v4H8ZM8 5H5v16h14V5h-3M8 12h8M8 16h5"
};

// Rincón del estadio de cada sección (DESIGN.md, «Apartados»): Jornada va con Clasificación y lo del menú
// «Más» con la Secretaría. Lo usa data-seccion para pintar la cabecera y el botón activo.
export const identidadDe = tab => (tab === "jornada" ? "tabla" : MAS.some(([id]) => id === tab) ? "mas" : tab);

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
