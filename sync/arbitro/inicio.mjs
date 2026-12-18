// Arranque de una liga: vaciar lo anterior y aplicar las opciones elegidas.
import {
  OPCIONES, cfg, parseFormacion, aplicarMezcla, pesosDe, usaNotas, ofertaMaquinaDe, ultimaTandaOfertas, completarOnce, clausulaBaseDe, estadoEquipos, mapaPuntos, nuevoAjuste, premiosJornada, proximoCierre,
  primeraSinEmpezar, puntuar, pujaMaxima, sanearAlineacion, alineacionValida, opcionValida, plantillaAleatoria, resultadoVoto, valorJuego, CONFIG_INICIAL
} from "../../shared/reglas.js";
import { firstMatch, log, now } from "./base.mjs";

// ---------- Inicio ----------
// La liga espera a que alguien pulse «Jugar» en la app (estado "arrancar"). Entonces se borra todo
// lo anterior y empieza de cero. Las pruebas de antes de existir este paso también se borran.
export const COLECCIONES = ["juegoEquipos", "juegoFichajes", "juegoPujas", "juegoMovs", "juegoJornadas", "juegoEventos", "juegoOfertas", "juegoCesiones", "juegoPropuestas", "juegoOps", "juegoVentas", "juegoSaldos", "juegoBajas", "juegoFavoritos", "juegoPerfiles"];

export async function vaciar(db) {
  for (const c of COLECCIONES) {
    for (;;) {
      const docs = (await db.collection(c).limit(400).get()).docs;
      if (!docs.length) break;
      const b = db.batch(); docs.forEach(d => b.delete(d.ref)); await b.commit();
    }
  }
  await Promise.all(["juego/mercado", "juego/valores", "juego/arbitro", "juego/temporada"].map(p => db.doc(p).delete().catch(() => {})));
}

export async function iniciar(db, s) {
  const estado = s.config?.estado;
  if (estado === "activa") return true;
  if (estado === "arrancar") {
    await vaciar(db);
    const n = s.actual?.numero || 1;
    const empezada = now >= firstMatch(s.actual);
    const opciones = Object.fromEntries(Object.entries(s.config.opciones || {}).map(([k, v]) => [k, k === "puntuacion" ? v : opcionValida(k, v)]).filter(([, v]) => v !== null && v !== undefined));
    s.config = { ...CONFIG_INICIAL, ...opciones, estado: "activa", creada: now, desdeJornada: primeraSinEmpezar(s.calendario?.jornadas, now) ?? (empezada ? n + 1 : n), mercadoV: 3, arrancadaPor: s.config.arrancadaPor || null };
    await db.doc("juego/config").set(s.config);
    s.mercado = null; s.ajuste = {}; s.equipos = {}; s.fichajes = {}; s.ventas = {};
    await db.collection("juegoEventos").add({ tipo: "inicio", publico: true, avisado: false, ts: now, para: [...s.miembros], titulo: "¡Arranca la liga!", texto: `Empieza la liga. Puntúa desde la jornada ${s.config.desdeJornada}`, tab: "mercado" });
    log(`Liga arrancada: puntúa desde la jornada ${s.config.desdeJornada}`);
    return true;
  }
  return false;
}
