// Valores y deuda máxima: lo que las reglas de la base de datos comprueban al pujar y subir cláusulas.
import { cfg, deudaConVentas, ventasAceptadas } from "../../../shared/reglas.js";
import { now, plantillaDe, valorDe, valorPlantilla } from "../base.mjs";

// Ofertas de otros miembros ya aceptadas por el dueño («acordadas»): se cobran en el cierre del mercado.
const acordadas = async db => (await db.collection("juegoOfertas").where("estado", "==", "acordada").get()).docs.map(d => d.data());

// Plazas que ocupa cada uno en su plantilla: sus jugadores (los cedidos de otro no son suyos, no cuentan) más las
// compras que ya le han aceptado («acordadas», donde es el comprador o.de) y se completan en el cierre.
const plazasDe = (s, m, ofertas) => plantillaDe(s, m).length + ofertas.filter(o => o.de === m).length;

// Deuda máxima de cada uno (lo que puede quedar en negativo al gastar: clausulazos, cesiones, ofertas y subidas de
// cláusula): el mismo % del valor de su plantilla que la puja máxima, más el dinero de las ventas que ya ha aceptado
// y se cobran en el cierre. Y las plazas ocupadas, para que las reglas corten lo que suma un jugador con la plantilla
// llena (las reglas no pueden contar una colección). Ambos van en juegoSaldos/{nombre}, que leen las reglas.
export async function limitesDeuda(db, s) {
  const c = cfg(s.config);
  const ofertas = await acordadas(db);
  for (const [m, e] of Object.entries(s.equipos)) {
    const limite = deudaConVentas(valorPlantilla(s, m), ventasAceptadas(m, s.mercado?.items, ofertas, s.fichajes), c);
    const plazas = plazasDe(s, m, ofertas);
    const cambios = {};
    if (limite !== e.limite) cambios.limite = limite;
    if (plazas !== e.plazas) cambios.plazas = plazas;
    if (!Object.keys(cambios).length) continue;
    await db.doc("juegoSaldos/" + m).set(cambios, { merge: true });
    Object.assign(e, cambios);
  }
}

// Valor de cada jugador en esta liga, para que las reglas de la base de datos comprueben los precios.
export async function publicarValores(db, s) {
  const valor = Object.fromEntries(s.pool.map(p => [String(p.id), valorDe(s, p.id)]));
  // Solo se miran los de la lista: los que se han ido siguen guardados y no deben forzar una escritura cada pasada.
  if (Object.entries(valor).some(([id, v]) => s.valores?.valor?.[id] !== v)) {
    await db.doc("juego/valores").set({ valor, valorFecha: now }, { merge: true });
    s.valores = { ...(s.valores || {}), valor: { ...s.valores?.valor, ...valor } };
  }
}
