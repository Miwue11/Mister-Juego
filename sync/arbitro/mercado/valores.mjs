// Valores y deuda máxima: lo que las reglas de la base de datos comprueban al pujar y subir cláusulas.
import { cfg, deudaConVentas, ventasAceptadas } from "../../../shared/reglas.js";
import { now, valorDe, valorPlantilla } from "../base.mjs";

// Ofertas de otros miembros ya aceptadas por el dueño («acordadas»): se cobran en el cierre del mercado.
const acordadas = async db => (await db.collection("juegoOfertas").where("estado", "==", "acordada").get()).docs.map(d => d.data());

// Deuda máxima de cada uno (lo que puede quedar en negativo al gastar: clausulazos, cesiones, ofertas y subidas de
// cláusula): el mismo % del valor de su plantilla que la puja máxima, más el dinero de las ventas que ya ha aceptado
// y se cobran en el cierre. Se guarda en juegoSaldos/{nombre}.limite para que lo comprueben las reglas.
export async function limitesDeuda(db, s) {
  const c = cfg(s.config);
  const ofertas = await acordadas(db);
  for (const [m, e] of Object.entries(s.equipos)) {
    const limite = deudaConVentas(valorPlantilla(s, m), ventasAceptadas(m, s.mercado?.items, ofertas, s.fichajes), c);
    if (limite === e.limite) continue;
    await db.doc("juegoSaldos/" + m).set({ limite }, { merge: true });
    e.limite = limite;
  }
}

// Valor de cada jugador en esta liga, para que las reglas de la base de datos comprueben los precios.
export async function publicarValores(db, s) {
  const valor = Object.fromEntries(s.pool.map(p => [String(p.id), valorDe(s, p.id)]));
  if (JSON.stringify(valor) !== JSON.stringify(s.valores?.valor || {})) {
    await db.doc("juego/valores").set({ valor, valorFecha: now }, { merge: true });
    s.valores = { ...(s.valores || {}), valor };
  }
}
