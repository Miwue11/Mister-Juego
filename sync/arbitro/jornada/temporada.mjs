// Resumen de la temporada (juego/temporada) para la pestaña Temporada de Clasificación y la crónica de la
// última jornada cerrada. Se rehace solo cuando se cierra una jornada o si aún no existe (así no gasta
// lecturas en cada pasada): lee las jornadas cerradas una vez y los móviles leen un solo documento.
import { resumenTemporada } from "../../../shared/reglas.js";
import { log, now, valorPlantilla } from "../base.mjs";
import { cronicaDe, puntosJornada, totalesAntes } from "./puntos.mjs";

// Crónica de la última jornada cerrada: la guardada al cerrarla o, si es de antes, calculada ahora.
async function cronicaUltima(db, s, ultima) {
  if (!ultima) return null;
  if (ultima.cronica) return ultima.cronica;
  const datos = await puntosJornada(db, s, ultima.numero);
  if (!datos) return null;
  // La general de antes de esa jornada: los totales de ahora menos lo que sumó en ella.
  const antes = Object.fromEntries(Object.entries(totalesAntes(s)).map(([m, t]) => [m, t - (ultima.puntos?.[m] || 0)]));
  return cronicaDe(s, ultima, ultima.numero, ultima.premios || {}, ultima.puntos || {}, ultima.detalle || {}, datos.pts, antes);
}

export async function publicarTemporada(db, s) {
  if (s.temporadaLista && !s.temporadaCambio) return;
  const cerradas = (await db.collection("juegoJornadas").where("cerrada", "==", true).get()).docs.map(d => ({ numero: +d.id, ...d.data() }));
  const valores = Object.fromEntries([...s.miembros].map(m => [m, valorPlantilla(s, m)]));
  const resumen = resumenTemporada(cerradas, s.fichajes, valores);
  const ultima = cerradas.find(j => j.numero === resumen.hasta);
  const cronica = await cronicaUltima(db, s, ultima);
  await db.doc("juego/temporada").set({ ...resumen, cronica, actualizado: now });
  s.temporadaLista = true;
  log(`Temporada: ${resumen.jornadas} jornadas cerradas resumidas`);
}
