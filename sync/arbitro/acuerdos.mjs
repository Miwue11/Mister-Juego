// Acuerdos entre jugadores y liga: cesiones, ofertas que caducan y votaciones.
import {
  MIEMBROS, OPCIONES, cfg, parseFormacion, aplicarMezcla, pesosDe, usaNotas, ofertaMaquinaDe, ultimaTandaOfertas, completarOnce, clausulaBaseDe, estadoEquipos, mapaPuntos, nuevoAjuste, premiosJornada, proximoCierre,
  puntuar, pujaMaxima, sanearAlineacion, alineacionValida, opcionValida, plantillaAleatoria, resultadoVoto, valorJuego, CONFIG_INICIAL
} from "../../shared/reglas.js";
import { Caja, log, now, quitarDeAlineacion } from "./base.mjs";

// ---------- Cesiones ----------
export async function cesiones(db, s) {
  const caja = new Caja(db);
  for (const [id, f] of Object.entries(s.fichajes)) {
    if (!f.cesion || f.cesion.hasta > now) continue;
    await quitarDeAlineacion(caja, s, f.cesion.a, id);
    await caja.op(b => b.update(db.doc("juegoFichajes/" + id), { cesion: null }));
    log(`Fin de la cesión de ${id} a ${f.cesion.a}`);
    f.cesion = null;
  }
  await caja.flush();
}

// ---------- Ofertas entre jugadores: caducan a las 72 h (o lo que diga la liga) ----------
export async function ofertas(db, s) {
  const horas = cfg(s?.config).ofertaHoras;
  const pend = (await db.collection("juegoOfertas").where("estado", "==", "pendiente").get()).docs;
  for (const d of pend) if (now - (d.data().ts || 0) > horas * 36e5) await d.ref.update({ estado: "caducada", resuelta: now });
}

// ---------- Votaciones ----------
export async function votaciones(db, s) {
  const c = cfg(s.config);
  const abiertas = (await db.collection("juegoPropuestas").where("estado", "==", "abierta").get()).docs;
  for (const d of abiertas) {
    const p = d.data();
    const r = resultadoVoto(p, now, s.miembros.length);
    if (!r) continue;
    const upd = { estado: r, resuelta: now };
    const valorOk = p.cambio ? opcionValida(p.cambio.clave, p.cambio.valor) : null;
    if (r === "aprobada" && p.cambio && valorOk !== null) {
      await db.doc("juego/config").set({ [p.cambio.clave]: valorOk }, { merge: true });
      upd.aplicada = true;
    } else if (r === "aprobada") upd.paraArbitro = true;
    await d.ref.update(upd);
    await db.collection("juegoEventos").add({ tipo: "voto", publico: true, avisado: false, ts: now, para: [...s.miembros],
      titulo: r === "aprobada" ? "Propuesta aprobada" : "Propuesta rechazada", texto: p.titulo, tab: "votos" });
    log(`Propuesta «${p.titulo}»: ${r}`);
  }
}
