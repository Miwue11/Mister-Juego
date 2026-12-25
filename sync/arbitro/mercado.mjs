// Mercado: orquesta cada pasada del árbitro (apertura, ofertas de la liga y cierre con pujas).
// El detalle vive en mercado/: sorteo, ofertas-liga, ventas, cierre, plantillas y valores.
import { cfg, proximoCierre } from "../../shared/reglas.js";
import { Caja, MERCADO_V, log, now } from "./base.mjs";
import { cerrarMercado } from "./mercado/cierre.mjs";
import { avisarOfertas, tandaOfertas } from "./mercado/ofertas-liga.mjs";
import { fijarDiasLiga, rellenar } from "./mercado/sorteo.mjs";
import { limitesDeuda } from "./mercado/valores.mjs";
import { ventasAlMercado } from "./mercado/ventas.mjs";

export { tandaOfertas } from "./mercado/ofertas-liga.mjs";
export { ventasAlMercado } from "./mercado/ventas.mjs";
export { plantillas } from "./mercado/plantillas.mjs";
export { publicarValores } from "./mercado/valores.mjs";

// Mercado más pequeño (16, entran 8 al día), como LaLiga Fantasy; solo se cambia una vez.
async function ajustarTamano(db, s) {
  if (s.config.mercadoV) return;
  s.config.tamMercado = 16;
  s.config.mercadoV = 3;
  await db.doc("juego/config").set({ tamMercado: 16, mercadoV: 3 }, { merge: true });
}

// Primer mercado: solo la mitad, para 48 h (se van en el segundo cierre). En el primer cierre entra la otra
// mitad, también para 48 h; desde ahí cada cierre se va la mitad más vieja y entra otra mitad nueva.
async function abrirMercado(db, s, c, cierre1, cierre2) {
  const items = rellenar(s, [], c, cierre2, Math.ceil(c.tamMercado / 2));
  await db.doc("juego/mercado").set({ items, cierre: cierre1, creado: now, version: MERCADO_V });
  log(`Mercado abierto con ${items.length} jugadores; cierra ${new Date(cierre1).toISOString()}`);
}

// Tanda de ofertas de la liga (5:00 y 17:00). La de las 17:00 se hace tras el cierre.
async function ofertasDeLaLiga(db, s, c) {
  const t = tandaOfertas(s, s.mercado.items || [], c);
  if (!t.nuevas.length) return;
  s.mercado.items = t.items;
  const caja = new Caja(db);
  await caja.op(b => b.update(db.doc("juego/mercado"), { items: t.items }));
  await avisarOfertas(caja, t.nuevas, s);
  await caja.flush();
  log(`Ofertas de la liga: ${t.nuevas.length}`);
}

export async function mercado(db, s) {
  fijarDiasLiga((now - (s.config.creada || now)) / 864e5);
  await ajustarTamano(db, s);
  const c = cfg(s.config);
  const cierre1 = proximoCierre(now, c.cierreHora);
  const cierre2 = proximoCierre(cierre1 + 6e4, c.cierreHora);
  if (!s.pool.length) { log("Sin pool de jugadores todavía (lo escribe la app de cláusulas)"); await limitesDeuda(db, s); return; }
  // Versión nueva del sorteo: si nadie ha pujado aún, se rehace el mercado.
  if (s.mercado && s.mercado.version !== MERCADO_V && (await db.collection("juegoPujas").limit(1).get()).empty) s.mercado = null;
  if (!s.mercado) { await limitesDeuda(db, s); return abrirMercado(db, s, c, cierre1, cierre2); }
  await ventasAlMercado(db, s);
  // Después de copiar las respuestas del mercado: el dinero de las ventas aceptadas ya cuenta en la deuda máxima.
  await limitesDeuda(db, s);
  if (now < s.mercado.cierre) return ofertasDeLaLiga(db, s, c);
  await cerrarMercado(db, s, cierre1, cierre2);
}
