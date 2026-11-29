// Suscripción a una colección entera mientras el componente está montado.
import { useEffect, useState } from "react";
import { watchCollection } from "../services/store.js";

export function useColeccion(path, opts) {
  const [rows, setRows] = useState([]);
  const key = JSON.stringify(opts || null);
  useEffect(() => watchCollection(path, setRows, () => setRows([]), opts), [path, key]);
  return rows;
}
