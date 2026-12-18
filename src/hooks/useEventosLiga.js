// Últimos sucesos de la liga (juegoEventos), compartidos por Inicio y el Tablón: una sola escucha y,
// al principio, solo los más recientes; «Ver más» amplía hasta el tope.
import { useColeccion } from "./useColeccion.js";

export const EVENTOS_INICIALES = 60;
export const EVENTOS_TOPE = 150;

// Opciones de la escucha (iguales en Inicio y Tablón para que la compartan).
const opciones = max => ({ order: { field: "ts", dir: "desc" }, max });

// eventos: lista de la más nueva a la más vieja; hayMas: si al ampliar llegarían más.
export function useEventosLiga(codigo, ampliado) {
  const max = ampliado ? EVENTOS_TOPE : EVENTOS_INICIALES;
  const eventos = useColeccion(`ligas/${codigo}/juegoEventos`, opciones(max));
  return { eventos, hayMas: !ampliado && eventos.length >= max };
}
