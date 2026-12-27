// Alineaciones fijas: al empezar el primer partido se congela el once de cada miembro para toda la jornada,
// con los jugadores y el once que tenía en ese momento (alInicio.mjs), aunque el árbitro pase unos minutos después.
import { cfg, completarOnce, sanearAlineacion } from "../../../shared/reglas.js";
import { Caja, disponibles, firstMatch, log, now, valorDe } from "../base.mjs";
import { estadoAlInicio } from "./alInicio.mjs";

// Once de seguridad y capitán automático (opciones de la liga). Devuelve el once, avisando si lo ha tocado.
async function completarHuecos(x, m, al, libres) {
  const { s, c, n, caja } = x;
  if (!c.onceAuto && !c.capitanAuto) return al;
  const r = completarOnce(c.onceAuto ? al : { ...al, formacion: al.formacion }, c.onceAuto ? libres : [], s.poolById, { capitanAuto: c.capitanAuto, conCapitan: c.capitan });
  if (!r.puestos.length && !r.capitanPuesto) return al;
  const nombres = r.puestos.map(id => s.poolById[id]?.n || id);
  const partes = [nombres.length ? `hemos puesto a ${nombres.join(", ")} en tus huecos` : "", r.capitanPuesto ? `capitán: ${s.poolById[r.al.capitan]?.n || "el de mejor media"}` : ""].filter(Boolean);
  await caja.evento({ tipo: "aviso", publico: false, titulo: "Once completado", texto: `Jornada ${n}: ${partes.join(", ")}`, para: [m], tab: "jornada" });
  return r.al;
}

// El once preparado aparte pasa a ser el público (sin quien ya no sea suyo) y el borrador se borra.
async function publicarBorrador(x, db, s, m) {
  const posDe = id => s.poolById[id]?.pos || 0;
  const alineacion = sanearAlineacion(s.equipos[m].borrador, disponibles(s, m), posDe);
  await x.caja.op(b => b.update(db.doc("juegoEquipos/" + m), { alineacion }));
  await x.caja.op(b => b.delete(db.doc("juegoBorradores/" + m)));
  const { borrador, ...resto } = s.equipos[m];
  s.equipos[m] = { ...resto, alineacion };
}

// La foto fija de un miembro: once, banquillo, capitán y datos para puntuar sin volver a mirar la plantilla.
function fotoFija(x, e, al, libres, negativos, m) {
  const { s, c } = x;
  const titulares = al.titulares;
  const banquillo = al.banquillo.filter(id => !titulares.includes(id));
  return {
    formacion: al.formacion || "4-4-2", titulares, banquillo, capitan: titulares.includes(al.capitan) ? al.capitan : null,
    posiciones: Object.fromEntries(libres.map(id => [id, s.poolById[id]?.pos || 0])),
    equipos: Object.fromEntries(libres.map(id => [id, s.poolById[id]?.eq || 0])),
    plantilla: libres, cero: c.negativoCero && (negativos ? !!negativos[m] : (+e.saldo || 0) < 0),
    valor: libres.reduce((a, id) => a + valorDe(s, id), 0)
  };
}

// leer: cómo se lee la liga en un momento pasado (solo lo cambian las pruebas).
export async function fijarAlineaciones(db, s, j = s.actual, leer = undefined) {
  const n = j?.numero;
  if (!n || n < (s.config.desdeJornada || 0)) return;
  const inicio = firstMatch(j);
  if (!(now >= inicio)) return;
  const ref = db.doc("juegoJornadas/" + n);
  const snap = await ref.get();
  if (snap.exists && snap.data().alineaciones) { (s.fijadas ||= new Set()).add(n); return; }
  const negativos = snap.exists ? snap.data().negativos : null;
  const antes = await estadoAlInicio(db, s, inicio, leer);
  const x = { s: antes, n, c: cfg(s.config), caja: new Caja(db) };
  const alineaciones = {};
  for (const [m, e] of Object.entries(antes.equipos)) {
    if (!e.inicio) continue;
    const libres = [...new Set(disponibles(antes, m, inicio))];
    const saneada = sanearAlineacion(e.borrador || e.alineacion || {}, libres, id => s.poolById[id]?.pos || 0);
    const al = await completarHuecos(x, m, saneada, libres);
    alineaciones[m] = fotoFija(x, e, al, libres, negativos, m);
  }
  // «fijas» es la copia que nadie puede tocar: con ella se comprueba el cambio del comodín al puntuar.
  // Va en el mismo lote que los onces preparados que se publican: si la pasada se corta, no queda nada a medias
  // y la siguiente lo repite entero.
  await x.caja.op(b => b.set(ref, { numero: n, inicio, alineaciones, fijas: alineaciones, creada: now, cerrada: false }, { merge: true }));
  for (const m of Object.keys(alineaciones)) if (s.equipos[m]?.borrador) await publicarBorrador(x, db, s, m);
  await x.caja.flush();
  (s.fijadas ||= new Set()).add(n);
  log(`Jornada ${n}: alineaciones fijadas (${Object.keys(alineaciones).length} equipos)`);
}
