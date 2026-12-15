// Temporal y de solo lectura: MPR de los casos con castigo de la J16 desde ESPN. No escribe nada.
import { cargarConfig } from "../mpr/config/cargar.mjs";
import { notasCompletas } from "../mpr/completo/index.mjs";
import { entradasDePartido } from "../mpr/proveedores/espn/entradas.mjs";
import { partidosDelDia, resumenDePartido } from "../mpr/integracion/espn.mjs";
const cfg = cargarConfig(), c = cfg.puntos.nota;
const quien = /Copete|Villares|Duro|Puado|Davinchi|Sivera|Febas|Pedro Díaz|Herrando|Mathew Ryan|Herrero|Zaid Romero|Marc Santos/;
for (const d of ["20261211", "20261212", "20261213", "20261214"]) for (const e of await partidosDelDia(d)) {
  if (e.estado === "pre") continue;
  const s = await resumenDePartido(e.id);
  const entradas = entradasDePartido(s, { partidoTerminado: e.estado === "post", xg: cfg.xg, umbrales: cfg.completo.umbrales });
  for (const n of notasCompletas(entradas, cfg)) if (quien.test(n.jugador)) console.log("CAS:" + JSON.stringify({ j: n.jugador, p: n.perfil, m: n.minutos, nota: n.nota, ptsNota: n.nota == null ? null : Math.max(c.minimo, Math.min(c.maximo, Math.round(c.puntosCentro + c.puntosPorNota * (n.nota - c.centro)))), D: Math.round(n.dimensiones?.D?.S), A: Math.round(n.dimensiones?.A?.S), C: Math.round(n.dimensiones?.C?.S) }));
}
