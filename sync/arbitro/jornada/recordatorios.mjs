// Recordatorios de la jornada (para el que entra poco): 24 h y 2 h antes del primer partido, con lo que
// le falta a tu once, y aviso de titulares lesionados (una vez por jugador y jornada).
import { cfg, lista, parseFormacion } from "../../../shared/reglas.js";
import { Caja, disponibles, firstMatch, log, now } from "../base.mjs";

export function problemasOnce(s, m, c) {
  const e = s.equipos[m], al = e?.borrador || e?.alineacion || {};
  const mios = new Set(disponibles(s, m));
  const tit = lista(al.titulares).filter(id => mios.has(id));
  const need = parseFormacion(al.formacion);
  const huecos = Math.max(0, Object.values(need).reduce((a, b) => a + b, 0) - tit.length);
  const lesionados = tit.filter(id => s.poolById[id]?.les);
  const sinCapitan = c.capitan && !c.capitanAuto && !tit.includes(al.capitan);
  return { huecos, lesionados, sinCapitan };
}

export function textoProblemas(s, p, c) {
  const partes = [];
  if (p.huecos) partes.push(`${p.huecos} hueco${p.huecos === 1 ? "" : "s"}${c.onceAuto ? " (se rellenarán solos)" : " (−4 cada uno)"}`);
  if (p.lesionados.length) partes.push(`lesionado${p.lesionados.length === 1 ? "" : "s"}: ${p.lesionados.map(id => s.poolById[id]?.n || id).join(", ")}`);
  if (p.sinCapitan) partes.push("sin capitán");
  return partes.join(", ");
}

// Un aviso por miembro con el estado de su once; devuelve el momento en que se hizo.
async function recordarATodos(x, titulo, cabecera) {
  for (const m of x.miembros) {
    const t = textoProblemas(x.s, problemasOnce(x.s, m, x.c), x.c);
    await x.caja.evento({ tipo: "aviso", publico: false, titulo, texto: t ? `${cabecera} Ojo: ${t}.` : `${cabecera} Tu once está listo.`, para: [m], tab: "equipo" });
  }
  return now;
}

// Los avisos de 24 h y de 2 h antes; cada uno se manda una sola vez.
async function recordarAntesDeEmpezar(x, jj, inicio) {
  const { n, adelantada } = x;
  const cuando = new Date(inicio).toLocaleString("es-ES", { weekday: "long", hour: "2-digit", minute: "2-digit", timeZone: "Europe/Madrid" });
  const nota = adelantada ? ` Empieza adelantada: el once que tengas entonces queda fijo para toda la jornada ${n}.` : "";
  const etiqueta = adelantada ? " (adelantada)" : "";
  const cambios = {};
  if (!jj.recordado24 && now >= inicio - 24 * 36e5 && now < inicio - 3 * 36e5) cambios.recordado24 = await recordarATodos(x, `Jornada ${n}${etiqueta} mañana`, `Empieza el ${cuando}.${nota}`);
  if (!jj.recordado2 && now >= inicio - 2 * 36e5) cambios.recordado2 = await recordarATodos(x, `Jornada ${n}${etiqueta} en 2 h`, `Se cierra tu once al empezar el primer partido.${nota}`);
  return cambios;
}

// Lesionados nuevos en tu once: devuelve los avisados actualizados, o null si no hay novedades.
async function avisarLesionados(x, jj) {
  const avisados = jj.lesAvisados || {};
  let nuevos = false;
  for (const m of x.miembros) {
    const ya = new Set(avisados[m] || []);
    const recientes = problemasOnce(x.s, m, x.c).lesionados.filter(id => !ya.has(id));
    if (!recientes.length) continue;
    avisados[m] = [...ya, ...recientes];
    nuevos = true;
    await x.caja.evento({ tipo: "aviso", publico: false, titulo: "Lesionado en tu once",
      texto: `${recientes.map(id => `${x.s.poolById[id]?.n || id} (${x.s.poolById[id]?.les})`).join(", ")}. Toca para cambiarlo.`, para: [m], tab: "equipo" });
  }
  return nuevos ? avisados : null;
}

export async function recordatorios(db, s, j = s.actual) {
  const n = j?.numero;
  if (!n || n < (s.config.desdeJornada || 0)) return;
  const inicio = firstMatch(j);
  if (!Number.isFinite(inicio) || now >= inicio || now < inicio - 4 * 864e5) return;
  const ref = db.doc("juegoJornadas/" + n);
  const jj = (await ref.get()).data() || {};
  const x = { s, n, adelantada: j !== s.actual, c: cfg(s.config), caja: new Caja(db),
    miembros: Object.entries(s.equipos).filter(([, e]) => e.inicio).map(([m]) => m) };
  const cambios = await recordarAntesDeEmpezar(x, jj, inicio);
  const lesAvisados = await avisarLesionados(x, jj);
  if (lesAvisados) cambios.lesAvisados = lesAvisados;
  if (!Object.keys(cambios).length) return;
  await x.caja.op(b => b.set(ref, { numero: n, ...cambios }, { merge: true }));
  await x.caja.flush();
  log(`Jornada ${n}: recordatorios ${Object.keys(cambios).join(", ")}`);
}
