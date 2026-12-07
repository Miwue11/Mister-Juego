// Valores y deuda máxima: lo que las reglas de la base de datos comprueban al pujar y subir cláusulas.
import { cfg, pujaMaxima } from "../../../shared/reglas.js";
import { now, valorDe, valorPlantilla } from "../base.mjs";

// Deuda máxima de cada uno (lo que puede quedar en negativo al subir cláusulas): el mismo % del valor de su
// plantilla que la puja máxima. Se guarda en juegoSaldos/{nombre}.limite para que lo comprueben las reglas.
export async function limitesDeuda(db, s) {
  const c = cfg(s.config);
  for (const [m, e] of Object.entries(s.equipos)) {
    const limite = Math.max(0, pujaMaxima(0, valorPlantilla(s, m), c));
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
