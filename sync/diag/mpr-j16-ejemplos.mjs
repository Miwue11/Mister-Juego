// Temporal y de solo lectura: calcula el MPR completo de los partidos de la J16 directamente desde ESPN y lo imprime (sin escribir nada).
import { cargarConfig } from "../mpr/config/cargar.mjs";
import { notasCompletas } from "../mpr/completo/index.mjs";
import { entradasDePartido } from "../mpr/proveedores/espn/entradas.mjs";
import { partidosDelDia, resumenDePartido } from "../mpr/integracion/espn.mjs";

const cfg = cargarConfig();
const filas = [];
for (const d of ["20261211", "20261212", "20261213", "20261214"]) for (const e of await partidosDelDia(d)) {
  if (e.estado === "pre") continue;
  const s = await resumenDePartido(e.id);
  const entradas = entradasDePartido(s, { partidoTerminado: e.estado === "post", xg: cfg.xg, umbrales: cfg.completo.umbrales });
  for (const n of notasCompletas(entradas, cfg)) filas.push({ id: e.id, ...n });
}
const r1 = v => v == null ? null : Math.round(v * 10) / 10;
for (const n of filas) console.log("MPR:" + JSON.stringify({ j: n.jugador, eq: n.equipo, p: n.perfil, m: n.minutos, n: n.nota, c: n.confianza, C: r1(n.dimensiones?.C?.S), D: r1(n.dimensiones?.D?.S), A: r1(n.dimensiones?.A?.S), cc: n.dimensiones?.C?.componentes, aa: n.dimensiones?.A?.componentes, h: (n.destacados || []).map(d => (d.signo > 0 ? "+" : "-") + d.texto) }));
