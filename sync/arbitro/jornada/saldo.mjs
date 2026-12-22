// Saldo: chequeo previo a la jornada (hay que estar en positivo 1 h antes del primer partido).
import { cfg } from "../../../shared/reglas.js";
import { firstMatch, log, now } from "../base.mjs";

// Saldo: hay que estar en positivo 1 h antes del primer partido. Se avisa 3 h antes a quien esté en negativo
// y a la hora justa se apunta quién empieza en negativo (esa jornada puntúa 0 y no cobra premio).
export async function chequeoSaldo(db, s, j = s.actual) {
  if (!cfg(s.config).negativoCero) return; // la liga ha quitado esta regla
  const n = j?.numero;
  if (!n || n < (s.config.desdeJornada || 0)) return;
  const inicio = firstMatch(j);
  if (!(now >= inicio - 3 * 36e5) || now >= inicio) return;
  const ref = db.doc("juegoJornadas/" + n);
  const jj = (await ref.get()).data() || {};
  const negativos = Object.entries(s.equipos).filter(([, e]) => e.inicio && (+e.saldo || 0) < 0).map(([m]) => m);
  const hora = new Date(inicio - 36e5).toLocaleTimeString("es-ES", { hour: "2-digit", minute: "2-digit", timeZone: "Europe/Madrid" });
  if (!jj.avisoNegativo && now < inicio - 36e5) {
    await ref.set({ numero: n, avisoNegativo: now }, { merge: true });
    if (negativos.length) await db.collection("juegoEventos").add({ tipo: "aviso", publico: false, avisado: false, ts: now, para: negativos,
      titulo: "Estás en negativo", texto: `Ponte en positivo antes de las ${hora} o la jornada ${n} puntuarás 0 y no cobrarás premio`, tab: "equipo" });
  }
  if (!jj.negativos && now >= inicio - 36e5) {
    await ref.set({ numero: n, inicio, negativos: Object.fromEntries(negativos.map(m => [m, true])), chequeo: now }, { merge: true });
    if (negativos.length) await db.collection("juegoEventos").add({ tipo: "aviso", publico: false, avisado: false, ts: now, para: negativos,
      titulo: "Jornada en negativo", texto: `Empiezas la jornada ${n} en negativo: puntúas 0 y no cobras premio`, tab: "jornada" });
    log(`Jornada ${n}: chequeo de saldo hecho (${negativos.length} en negativo)`);
  }
}
