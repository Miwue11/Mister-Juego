// Cesiones de la liga en tiempo real (las ofrecidas, aceptadas y en curso).
import { useEffect, useState } from "react";
import { watchCollection } from "../../services/store.js";
import { useJuego } from "../../state/JuegoProvider.jsx";

// Lista de cesiones de la liga.
export function useCesiones() {
  const { codigo } = useJuego();
  const [rows, setRows] = useState([]);
  useEffect(() => (codigo ? watchCollection(`ligas/${codigo}/juegoCesiones`, setRows, () => setRows([])) : undefined), [codigo]);
  return rows;
}
