// Historial de un jugador jornada a jornada con lo de la liga: sus puntos con la fórmula de la liga (no los de Mister)
// y sus eventos (tarjetas). Lee una vez los partidos (jornadas/{n}) y las notas (notas/j{n}) y los guarda un rato en memoria.
import { useEffect, useMemo, useState } from "react";
import { doc, getDoc } from "firebase/firestore";
import { db } from "../../config/firebase.js";
import { aplicarMezcla, mapaPuntos, usaNotas } from "../../../shared/reglas.js";
import { eventosEnPartidos } from "../../lib/partidos/eventosDe.js";

const VIGENCIA = 5 * 60 * 1000;
const cache = new Map();

const leer = async path => {
  const hit = cache.get(path);
  if (hit && Date.now() - hit.t < VIGENCIA) return hit.d;
  const d = (await getDoc(doc(db, path))).data() || null;
  cache.set(path, { t: Date.now(), d });
  return d;
};

// { pts: { [n]: puntos de la liga } | null si la liga no usa notas, eventos: { [n]: eventos del jugador } }.
export function useHistorialLiga(j, id, jornadas) {
  const [datos, setDatos] = useState({ pts: {}, eventos: {} });
  const activo = usaNotas(j.pesos);
  const actual = j.actual?.numero;
  const ns = useMemo(() => (jornadas || []).filter(x => x.jugo && x.n !== actual).map(x => x.n), [jornadas, actual]);
  useEffect(() => {
    let vivo = true;
    Promise.all(ns.map(async n => {
      const [p, notas] = await Promise.all([leer("jornadas/" + n), activo ? leer("notas/j" + n) : null]);
      const v = activo && p?.partidos?.length ? aplicarMezcla(mapaPuntos(p.partidos), notas?.jugadores || {}, j.pesos)[id] : null;
      return [n, v?.jugado ? v.pts : null, eventosEnPartidos(p?.partidos, id)];
    })).then(r => {
      if (!vivo) return;
      setDatos({ pts: Object.fromEntries(r.filter(x => x[1] != null).map(x => [x[0], x[1]])), eventos: Object.fromEntries(r.map(x => [x[0], x[2]])) });
    }).catch(() => {});
    return () => { vivo = false; };
  }, [activo, ns, id, j.pesos]);
  return useMemo(() => {
    const v = j.puntosEnVivo?.[id];
    const evActual = actual != null ? eventosEnPartidos(j.actual?.partidos, id) : [];
    const pts = activo ? { ...datos.pts, ...(actual != null && v?.jugado ? { [actual]: v.pts } : {}) } : null;
    return { pts, eventos: { ...datos.eventos, ...(actual != null && evActual.length ? { [actual]: evActual } : {}) } };
  }, [activo, datos, j.puntosEnVivo, j.actual, id, actual]);
}
