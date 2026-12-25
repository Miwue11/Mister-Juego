// Suscripción a una colección entera mientras el componente está montado.
import { useEffect, useState } from "react";
import { watchCollection } from "../services/store.js";

// Una colección de Firestore en tiempo real, como lista; null hasta que llega (vacía si no se puede leer).
export function useColeccion(path, opts) {
  const [rows, setRows] = useState(null);
  const key = JSON.stringify(opts || null);
  useEffect(() => watchCollection(path, setRows, () => setRows([]), opts), [path, key]);
  return rows;
}
