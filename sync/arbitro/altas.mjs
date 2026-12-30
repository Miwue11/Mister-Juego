// Registro de la lista de jugadores (pool/registro, común a todas las ligas): quién acaba de llegar a LaLiga.
import { conAltas, listaFiable, recienLlegados } from "../../shared/reglas.js";
import { now } from "./base.mjs";

const REGISTRO = "pool/registro";

// Lee el registro, apunta las altas y deja en `s` el registro y los recién llegados (para el sorteo del mercado).
export async function altas(db, s) {
  const ref = db.raiz.doc(REGISTRO);
  const antes = (await ref.get()).data() || null;
  s.registro = antes;
  if (listaFiable(s.pool, s.fuentePool, antes)) {
    s.registro = conAltas(antes, s.pool, now);
    if (s.registro !== antes) await ref.set(s.registro);
  }
  s.nuevos = recienLlegados(s.registro, now);
}
