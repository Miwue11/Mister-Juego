// Abandonar la liga: el miembro lo pide desde la app (juegoBajas/{nombre}) y aquí se hace todo de una vez.
// Sus jugadores vuelven al mercado como libres, desaparecen su equipo, saldo, pujas, ofertas, ventas y
// cesiones, y deja de ser miembro. Si era el admin, pasa a serlo el miembro más antiguo; si era el
// último, la liga se borra entera.
import { FieldValue } from "firebase-admin/firestore";
import { borrarLiga } from "./borrar.mjs";
import { log, now } from "./base.mjs";

const DIA = 864e5;

// Borra los documentos de una consulta en lotes.
async function borrarTodos(docs, db) {
  for (let i = 0; i < docs.length; i += 400) {
    const b = db.batch();
    docs.slice(i, i + 400).forEach(d => b.delete(d.ref));
    await b.commit();
  }
}

// Procesa todas las bajas pedidas en la liga. db es la vista de la liga (vistaLiga).
export async function bajas(db, s, ligaDoc) {
  const pedidas = (await db.collection("juegoBajas").get()).docs;
  if (!pedidas.length) return;
  const raiz = db.raiz;
  const codigo = ligaDoc.id;
  for (const p of pedidas) {
    const n = p.id;
    const liga = (await raiz.doc("ligas/" + codigo).get()).data() || {};
    const m = liga.miembros?.[n];
    if (!m) { await p.ref.delete(); continue; }
    const quedan = Object.keys(liga.miembros).filter(x => x !== n);
    if (!quedan.length) { await borrarLiga(raiz, codigo); log(`Liga ${codigo} borrada: se ha ido el último miembro`); return; }

    // 1. Sus jugadores vuelven al mercado, libres, durante 48 h.
    const suyos = Object.entries(s.fichajes).filter(([, f]) => f.dueno === n);
    const cierre = s.mercado?.cierre || now + DIA;
    const ya = new Set((s.mercado?.items || []).map(i => String(i.id)));
    const nuevos = suyos.filter(([id]) => !ya.has(String(id)))
      .map(([id, f]) => ({ id: f.id ?? (isNaN(+id) ? id : +id), desde: now, hasta: cierre + DIA }));
    // Los que le había cedido otro vuelven a su dueño.
    const cedidosAEl = Object.entries(s.fichajes).filter(([, f]) => f.cesion?.a === n && f.dueno !== n);
    const b = db.batch();
    suyos.forEach(([id]) => b.delete(db.doc("juegoFichajes/" + id)));
    cedidosAEl.forEach(([id]) => b.update(db.doc("juegoFichajes/" + id), { cesion: FieldValue.delete() }));
    // Sus ventas, ya sin dueño, salen del mercado y entran como libres.
    const items = (s.mercado?.items || []).map(i => (i.vendedor === n ? { id: i.id, desde: now, hasta: cierre + DIA } : i));
    if (s.mercado) b.update(db.doc("juego/mercado"), { items: [...items, ...nuevos] });
    b.delete(db.doc("juegoEquipos/" + n));
    b.delete(db.doc("juegoSaldos/" + n));
    await b.commit();

    // 2. Ofertas que él había aceptado: al que ofreció se le devuelve el dinero reservado.
    const acordadas = (await db.collection("juegoOfertas").where("a", "==", n).where("estado", "==", "acordada").get()).docs.map(d => d.data());
    for (const o of acordadas) {
      if (!o.reservada || !quedan.includes(o.de)) continue;
      await db.collection("juegoMovs").add({ member: o.de, cantidad: o.cantidad, concepto: "Devuelto: el vendedor dejó la liga", tipo: "oferta", ts: now });
      await db.doc("juegoSaldos/" + o.de).set({ saldo: FieldValue.increment(o.cantidad) }, { merge: true });
    }

    // Lo que queda a su nombre: pujas, ventas, ofertas y cesiones.
    const q = (col, campo) => db.collection(col).where(campo, "==", n).get().then(r => r.docs);
    await borrarTodos([
      ...await q("juegoPujas", "member"), ...await q("juegoVentas", "vendedor"),
      ...await q("juegoOfertas", "de"), ...await q("juegoOfertas", "a"),
      ...await q("juegoCesiones", "de"), ...await q("juegoCesiones", "a")
    ], raiz);

    // 3. Deja de ser miembro (y de ver la liga en sus móviles).
    const admins = (liga.admins || []).filter(a => a !== n);
    if (!admins.length) admins.push([...quedan].sort((a, c) => (liga.miembros[a].unido || 0) - (liga.miembros[c].unido || 0))[0]);
    const uids = m.uids || [];
    await raiz.doc("ligas/" + codigo).update({
      [`miembros.${n}`]: FieldValue.delete(), admins,
      ...(uids.length ? { uids: FieldValue.arrayRemove(...uids) } : {}),
      ...(admins[0] && !liga.miembros[admins[0]]?.admin ? { [`miembros.${admins[0]}.admin`]: true } : {})
    });
    for (const u of uids) await raiz.doc("usuarios/" + u).set({ ligas: FieldValue.arrayRemove(codigo) }, { merge: true });

    // 4. Aviso en el tablón y fin.
    await db.collection("juegoEventos").add({ tipo: "baja", publico: true, avisado: false, ts: now, autor: n,
      titulo: "Baja en la liga", texto: `${n} abandona la liga: sus ${suyos.length} jugadores vuelven al mercado`, para: quedan, tab: "mercado" });
    await p.ref.delete();
    log(`Baja procesada: ${suyos.length} jugadores al mercado`);
    suyos.forEach(([id]) => delete s.fichajes[id]);
    if (s.mercado) s.mercado.items = [...items, ...nuevos];
    s.miembros = s.miembros.filter(x => x !== n);
    delete s.equipos?.[n];
  }
}
