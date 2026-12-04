// Jornada: chequeo de saldo, recordatorios, alineaciones fijas, puntos y premios.
import {
  onceIdeal, MIEMBROS, OPCIONES, cfg, parseFormacion, aplicarMezcla, pesosDe, usaNotas, ofertaMaquinaDe, ultimaTandaOfertas, completarOnce, clausulaBaseDe, estadoEquipos, mapaPuntos, nuevoAjuste, premiosJornada, proximoCierre,
  puntuar, jornadaAcabada, pujaMaxima, sanearAlineacion, alineacionValida, opcionValida, plantillaAleatoria, resultadoVoto, valorJuego, CONFIG_INICIAL
} from "../../shared/reglas.js";
import { Caja, FV, disponibles, firstMatch, log, now, valorDe, valorPlantilla } from "./base.mjs";

// Saldo: hay que estar en positivo 1 h antes del primer partido. Se avisa 3 h antes a quien esté en negativo
// y a la hora justa se apunta quién empieza en negativo (esa jornada puntúa 0).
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
      titulo: "Estás en negativo", texto: `Ponte en positivo antes de las ${hora} o la jornada ${n} puntuarás 0`, tab: "equipo" });
  }
  if (!jj.negativos && now >= inicio - 36e5) {
    await ref.set({ numero: n, inicio, negativos: Object.fromEntries(negativos.map(m => [m, true])), chequeo: now }, { merge: true });
    if (negativos.length) await db.collection("juegoEventos").add({ tipo: "aviso", publico: false, avisado: false, ts: now, para: negativos,
      titulo: "Jornada en negativo", texto: `Empiezas la jornada ${n} en negativo: puntúas 0`, tab: "jornada" });
    log(`Jornada ${n}: chequeo de saldo hecho (${negativos.length} en negativo)`);
  }
}

// ---------- Recordatorios (para el que entra poco) ----------
// 24 h y 2 h antes del primer partido: aviso con lo que le falta a tu once. Y en cuanto un titular
// tuyo aparece lesionado en Mister, aviso una vez por jugador y jornada.
export function problemasOnce(s, m, c) {
  const e = s.equipos[m], al = e?.alineacion || {};
  const mios = new Set(disponibles(s, m));
  const tit = (al.titulares || []).filter(id => mios.has(id));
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
  return partes.join(" · ");
}

export async function recordatorios(db, s, j = s.actual) {
  const n = j?.numero;
  const adelantada = j !== s.actual;
  if (!n || n < (s.config.desdeJornada || 0)) return;
  const inicio = firstMatch(j);
  if (!Number.isFinite(inicio) || now >= inicio || now < inicio - 4 * 864e5) return;
  const c = cfg(s.config);
  const ref = db.doc("juegoJornadas/" + n);
  const jj = (await ref.get()).data() || {};
  const miembros = Object.entries(s.equipos).filter(([, e]) => e.inicio).map(([m]) => m);
  const cuando = new Date(inicio).toLocaleString("es-ES", { weekday: "long", hour: "2-digit", minute: "2-digit", timeZone: "Europe/Madrid" });
  const caja = new Caja(db);
  const cambios = {};
  const recordar = async (clave, titulo, cabecera) => {
    cambios[clave] = now;
    for (const m of miembros) {
      const t = textoProblemas(s, problemasOnce(s, m, c), c);
      await caja.evento({ tipo: "aviso", publico: false, titulo, texto: t ? `${cabecera} Ojo: ${t}.` : `${cabecera} Tu once está listo.`, para: [m], tab: "equipo" });
    }
  };
  const nota = adelantada ? ` Empieza adelantada: el once que tengas entonces queda fijo para toda la jornada ${n}.` : "";
  if (!jj.recordado24 && now >= inicio - 24 * 36e5 && now < inicio - 3 * 36e5) await recordar("recordado24", `Jornada ${n}${adelantada ? " (adelantada)" : ""} mañana`, `Empieza el ${cuando}.${nota}`);
  if (!jj.recordado2 && now >= inicio - 2 * 36e5) await recordar("recordado2", `Jornada ${n}${adelantada ? " (adelantada)" : ""} en 2 h`, `Se cierra tu once al empezar el primer partido.${nota}`);
  // Lesionados nuevos en tu once.
  const avisados = jj.lesAvisados || {};
  let nuevos = false;
  for (const m of miembros) {
    const p = problemasOnce(s, m, c);
    const ya = new Set(avisados[m] || []);
    const recientes = p.lesionados.filter(id => !ya.has(id));
    if (!recientes.length) continue;
    avisados[m] = [...ya, ...recientes];
    nuevos = true;
    await caja.evento({ tipo: "aviso", publico: false, titulo: "Lesionado en tu once",
      texto: `${recientes.map(id => `${s.poolById[id]?.n || id} (${s.poolById[id]?.les})`).join(", ")}. Toca para cambiarlo.`, para: [m], tab: "equipo" });
  }
  if (nuevos) cambios.lesAvisados = avisados;
  if (Object.keys(cambios).length) {
    await caja.op(b => b.set(ref, { numero: n, ...cambios }, { merge: true }));
    await caja.flush();
    log(`Jornada ${n}: recordatorios ${Object.keys(cambios).join(", ")}`);
  }
}

export async function fijarAlineaciones(db, s, j = s.actual) {
  const n = j?.numero;
  if (!n || n < (s.config.desdeJornada || 0)) return;
  const inicio = firstMatch(j);
  if (!(now >= inicio)) return;
  const ref = db.doc("juegoJornadas/" + n);
  const snap = await ref.get();
  if (snap.exists && snap.data().alineaciones) return;
  const negativos = snap.exists ? snap.data().negativos : null;
  const alineaciones = {};
  const c = cfg(s.config);
  const caja = new Caja(db);
  for (const [m, e] of Object.entries(s.equipos)) {
    if (!e.inicio) continue;
    const libres = new Set(disponibles(s, m));
    let al = e.alineacion || {};
    al = sanearAlineacion(al, [...libres], id => s.poolById[id]?.pos || 0);
    // Once de seguridad y capitán automático (opciones de la liga).
    if (c.onceAuto || c.capitanAuto) {
      const r = completarOnce(c.onceAuto ? al : { ...al, formacion: al.formacion }, c.onceAuto ? [...libres] : [], s.poolById, { capitanAuto: c.capitanAuto, conCapitan: c.capitan });
      if (r.puestos.length || r.capitanPuesto) {
        al = r.al;
        const nombres = r.puestos.map(id => s.poolById[id]?.n || id);
        const partes = [nombres.length ? `hemos puesto a ${nombres.join(", ")} en tus huecos` : "", r.capitanPuesto ? `capitán: ${s.poolById[al.capitan]?.n || "el de mejor media"}` : ""].filter(Boolean);
        await caja.evento({ tipo: "aviso", publico: false, titulo: "Once completado", texto: `Jornada ${n}: ${partes.join(" · ")}`, para: [m], tab: "jornada" });
      }
    }
    const titulares = al.titulares;
    const banquillo = al.banquillo.filter(id => !titulares.includes(id));
    const posiciones = Object.fromEntries([...libres].map(id => [id, s.poolById[id]?.pos || 0]));
    alineaciones[m] = {
      formacion: al.formacion || "4-4-2", titulares, banquillo, capitan: titulares.includes(al.capitan) ? al.capitan : null,
      posiciones, equipos: Object.fromEntries([...libres].map(id => [id, s.poolById[id]?.eq || 0])), plantilla: [...libres], cero: c.negativoCero && (negativos ? !!negativos[m] : (+e.saldo || 0) < 0), valor: [...libres].reduce((a, id) => a + valorDe(s, id), 0)
    };
  }
  // «fijas» es la copia que nadie puede tocar: con ella se comprueba el cambio del comodín al puntuar.
  await ref.set({ numero: n, inicio, alineaciones, fijas: alineaciones, creada: now, cerrada: false }, { merge: true });
  await caja.flush();
  log(`Jornada ${n}: alineaciones fijadas (${Object.keys(alineaciones).length} equipos)`);
}

export async function puntuarJornadas(db, s) {
  const abiertas = (await db.collection("juegoJornadas").where("cerrada", "==", false).get()).docs;
  const caja = new Caja(db);
  for (const d of abiertas) {
    const jj = d.data();
    const mister = await db.doc("jornadas/" + jj.numero).get();
    if (!mister.exists) continue;
    const mj = mister.data();
    const pesos = pesosDe(s.config);
    const conNotas = usaNotas(pesos);
    const notasDoc = (await db.doc("notas/j" + jj.numero).get()).data() || null;
    const pts = aplicarMezcla(mapaPuntos(mj.partidos), conNotas ? notasDoc?.jugadores || {} : {}, pesos);
    // Respaldo sin Mister: si su jornada lleva más de 6 h sin actualizarse (sesión caída), los partidos que
    // FutbolFantasy da por terminados (notas/j{n}, ya emparejados con los de Mister) cuentan como jugados.
    const misterParado = now - (mj.actualizado || 0) > 6 * 36e5;
    const terminadosFF = new Set(Object.values(notasDoc?.partidos || {}).filter(p => p.terminado && p.mister).map(p => String(p.mister)));
    const partidos = misterParado ? (mj.partidos || []).map(p => (p.estado !== "played" && terminadosFF.has(String(p.id)) ? { ...p, estado: "played", respaldo: true } : p)) : (mj.partidos || []);
    const porRespaldo = partidos.some(p => p.respaldo);
    const estados = estadoEquipos(mj.partidos);
    // Once ideal con la puntuación de la liga (no el de Mister): cambia según el sistema de puntos elegido.
    const idealIds = new Set((onceIdeal(pts)?.jugadores || []).map(p => String(p.id)));
    const puntos = {}, enIdeal = {}, valor = {}, detalle = {};
    for (const [m, al0] of Object.entries(jj.fijas || jj.alineaciones || {})) {
      const al = alineacionValida(jj.alineaciones?.[m], jj.fijas?.[m] || al0);
      const r = puntuar(al, pts, { capitan: cfg(s.config).capitan, suplentes: cfg(s.config).suplentes, estados });
      puntos[m] = al.cero ? 0 : r.total;
      detalle[m] = r.detalle;
      enIdeal[m] = r.detalle.filter(x => idealIds.has(String(x.quien))).length;
      valor[m] = al.valor || 0;
    }
    // Aplazados: la jornada sigue abierta hasta que se jueguen (o se cancelen oficialmente).
    let acabada = jornadaAcabada(partidos) && (mj.estado === "finished" || mj.cerrada || mj.premios || porRespaldo);
    if (acabada && porRespaldo) log(`Jornada ${jj.numero}: se cierra con el respaldo de FutbolFantasy (Mister sin actualizar)`);
    // Con cronistas en la mezcla, se espera a que publiquen (o a 3 días del último partido).
    if (acabada && conNotas && !notasDoc?.completa) {
      const ultimo = Math.max(...partidos.filter(p => p.estado === "played").map(p => p.ts || 0));
      if (now - ultimo < 3 * 864e5) acabada = false;
    }
    if (!acabada) {
      await caja.op(b => b.set(d.ref, { puntos, detalle, cerrada: false, actualizado: now }, { merge: true }));
      continue;
    }
    const premios = premiosJornada(puntos, enIdeal, valor, cfg(s.config));
    for (const [m, p] of Object.entries(premios)) {
      await caja.mov(m, p.total, `Premio jornada ${jj.numero}: ${p.puesto}º${p.ideal ? ` + ${p.ideal / 1e6} M once ideal` : ""}`, "premio");
      await caja.op(b => b.set(db.doc("juegoEquipos/" + m), { total: FV.increment(puntos[m]), jornadas: FV.increment(1) }, { merge: true }));
    }
    const c = cfg(s.config);
    if (c.salarios) for (const m of Object.keys(premios)) {
      const sal = Math.round(valorPlantilla(s, m) * c.salarioPct / 100);
      if (sal) await caja.mov(m, -sal, `Salarios jornada ${jj.numero} (${c.salarioPct} %)`, "salario");
    }
    await caja.op(b => b.set(d.ref, { puntos, detalle, premios, enIdeal, cerrada: true, actualizado: now }, { merge: true }));
    const gana = Object.entries(premios).sort((a, b) => a[1].puesto - b[1].puesto)[0];
    if (gana) {
      // Resumen para el tablón: clasificación con premios, el mejor jugador de la jornada y el farolillo rojo.
      const ranking = Object.entries(premios).sort((a, b) => a[1].puesto - b[1].puesto)
        .map(([m, p]) => ({ m, pts: p.pts, puesto: p.puesto, premio: p.total, ideal: p.idealN || 0 }));
      let mejor = null;
      for (const [m, det] of Object.entries(detalle || {})) for (const d of det || []) {
        if (d.quien && (mejor === null || d.pts > mejor.pts)) mejor = { id: d.quien, m, pts: d.pts };
      }
      const ultimo = ranking.length > 2 ? ranking[ranking.length - 1] : null;
      await caja.evento({ tipo: "jornada", numero: jj.numero, ranking, mejor, ultimo: ultimo?.m || null,
        texto: `Jornada ${jj.numero}: gana ${gana[0]} con ${gana[1].pts} puntos${ultimo ? ` · farolillo rojo: ${ultimo.m}` : ""}`,
        titulo: `Jornada ${jj.numero}`, para: [...s.miembros], tab: "muro" });
    }
    log(`Jornada ${jj.numero} cerrada: ${JSON.stringify(puntos)}`);
  }
  await caja.flush();
}
