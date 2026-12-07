// Plantillas aleatorias pedidas desde el móvil.
import { cfg, clausulaBaseDe, plantillaAleatoria } from "../../../shared/reglas.js";
import { Caja, log, now, valorDe } from "../base.mjs";

// Plantillas aleatorias pedidas desde el móvil: el sorteo y el cobro los hace el árbitro.
export async function plantillas(db, s) {
  const c = cfg(s.config);
  for (const [m, e] of Object.entries(s.equipos)) {
    if (!e.pideAleatorio) continue;
    // Reelección por el arreglo del 1 dic: solo si sigue sin jugadores y con el saldo inicial intacto.
    if (e.reelegido && (Object.values(s.fichajes).some(f => f.dueno === m) || e.saldo !== c.saldoInicial)) {
      const caja = new Caja(db);
      await caja.op(b => b.update(db.doc("juegoEquipos/" + m), { pideAleatorio: false, inicio: "vacio" }));
      await caja.flush();
      e.pideAleatorio = false;
      log("Reelección rechazada: ya tenía jugadores o había gastado saldo");
      continue;
    }
    const ocupados = new Set([...Object.keys(s.fichajes), ...(s.mercado?.items || []).map(i => String(i.id))]);
    const r = plantillaAleatoria(s.pool, ocupados, id => valorDe(s, id), c.saldoInicial);
    const caja = new Caja(db);
    if (!r) {
      const libres = [1, 2, 3, 4].map(pos => s.pool.filter(p => +p.pos === pos && !ocupados.has(String(p.id))).length);
      console.warn(`Plantilla aleatoria imposible (libres por puesto PT/DF/MC/DL: ${libres.join("/")}, pool ${s.pool.length}): empieza vacío`);
      await caja.op(b => b.update(db.doc("juegoEquipos/" + m), { pideAleatorio: false, inicio: "vacio" }));
      await caja.evento({ tipo: "aviso", publico: false, titulo: "No se pudo rellenar tu equipo", texto: "No quedaban jugadores libres suficientes: empiezas con la plantilla vacía y todo tu saldo", para: [m], tab: "mercado" });
      await caja.flush(); continue;
    }
    for (const p of r.elegidos) {
      const v = valorDe(s, p.id);
      const f = { id: p.id, dueno: m, compra: v, fecha: now, clausulaBase: clausulaBaseDe(v, v, c), subidas: 0, invertido: 0, blindadoHasta: 0, cesion: null, origen: "inicial" };
      s.fichajes[String(p.id)] = f;
      await caja.op(b => b.set(db.doc("juegoFichajes/" + p.id), f));
    }
    await caja.op(b => b.update(db.doc("juegoEquipos/" + m), { pideAleatorio: false, inicio: "aleatorio", alineacion: r.alineacion }));
    await caja.mov(m, -r.total, `Plantilla aleatoria (${r.elegidos.length} jugadores)`, "inicio");
    await caja.evento({ tipo: "aviso", publico: false, titulo: "Plantilla lista", texto: `Ya tienes tus ${r.elegidos.length} jugadores`, para: [m], tab: "equipo" });
    await caja.flush();
    e.pideAleatorio = false;
    log(`Plantilla aleatoria para ${m}: ${r.elegidos.length} jugadores`);
  }
}
