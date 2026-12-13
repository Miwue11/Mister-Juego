// Puntos de un jugador en cada jornada con la fórmula de la liga (no los de Mister), para la gráfica de su ficha.
// Lee una vez los partidos (jornadas/{n}) y las notas (notas/j{n}) de cada jornada y los guarda un rato en memoria.
import { useEffect, useMemo, useState } from "react";
import { doc, getDoc } from "firebase/firestore";
import { db } from "../../config/firebase.js";
import { aplicarMezcla, mapaPuntos, usaNotas } from "../../../shared/reglas.js";

const VIGENCIA = 5 * 60 * 1000;
const cache = new Map();

const leer = async path => {
  const hit = cache.get(path);
  if (hit && Date.now() - hit.t < VIGENCIA) return hit.d;
  const d = (await getDoc(doc(db, path))).data() || null;
  cache.set(path, { t: Date.now(), d });
  return d;
};

// { [n]: puntos de la liga } de las jornadas pedidas (la actual sale del estado ya cargado).
export function usePuntosLiga(j, id, jornadas) {
  const [datos, setDatos] = useState({});
  const activo = usaNotas(j.pesos);
  const actual = j.actual?.numero;
  const ns = useMemo(() => (jornadas || []).filter(x => x.jugo && x.n !== actual).map(x => x.n), [jornadas, actual]);
  useEffect(() => {
    if (!activo) return;
    let vivo = true;
    Promise.all(ns.map(async n => {
      const [p, notas] = await Promise.all([leer("jornadas/" + n), leer("notas/j" + n)]);
      const v = p?.partidos?.length ? aplicarMezcla(mapaPuntos(p.partidos), notas?.jugadores || {}, j.pesos)[id] : null;
      return [n, v?.jugado ? v.pts : null];
    })).then(r => { if (vivo) setDatos(Object.fromEntries(r.filter(([, v]) => v != null))); }).catch(() => {});
    return () => { vivo = false; };
  }, [activo, ns, id, j.pesos]);
  return useMemo(() => {
    if (!activo) return null;
    const out = { ...datos };
    const v = j.puntosEnVivo?.[id];
    if (actual != null && v?.jugado) out[actual] = v.pts;
    return out;
  }, [activo, datos, j.puntosEnVivo, id, actual]);
}
