// TEMPORAL (VALOR-001): lee ESPN de la J1 a hoy, sin Firebase ni secretos, y lo deja en un artefacto. No escribe en ningún otro sitio.
import { writeFileSync } from "node:fs";
import { cargarConfig } from "./mpr/config/cargar.mjs";
import { entradasDePartido } from "./mpr/proveedores/espn/entradas.mjs";
import { resumenDePartido } from "./mpr/integracion/espn.mjs";

const cfg = cargarConfig(), BASE = "https://site.api.espn.com/apis/site/v2/sports/soccer/esp.1";
const json = async u => { const r = await fetch(u, { signal: AbortSignal.timeout(20000) }); return r.ok ? r.json() : { error: r.status }; };
async function enTandas(lista, k, f) { const out = []; for (let i = 0; i < lista.length; i += k) out.push(...await Promise.all(lista.slice(i, i + k).map(f))); return out; }

const eventos = [];
for (const rango of ["20260801-20260930", "20261001-20261115", "20261116-20261230", "20261231-20270615"]) {
  const d = await json(`${BASE}/scoreboard?dates=${rango}&limit=400`);
  eventos.push(...(d.events || []).map(e => ({ id: e.id, ts: Date.parse(e.date), estado: e.status?.type?.state, equipos: e.competitions?.[0]?.competitors?.map(c => c.team?.displayName) })));
}
console.log("eventos", eventos.length, "jugados", eventos.filter(e => e.estado === "post").length);
const partidos = await enTandas(eventos.filter(e => e.estado === "post"), 5, async e => {
  try { return { ...e, entradas: entradasDePartido(await resumenDePartido(e.id), { partidoTerminado: true, xg: cfg.xg, umbrales: cfg.completo.umbrales }) }; }
  catch (err) { return { ...e, error: err.message }; }
});
const equipos = (await json(`${BASE}/teams`)).sports?.[0]?.leagues?.[0]?.teams?.map(t => ({ id: t.team.id, nombre: t.team.displayName })) || [];
const plantillas = await enTandas(equipos, 5, async t => ({ ...t, r: await json(`${BASE}/teams/${t.id}/roster`) }));
const lesiones = await json(`${BASE}/injuries`);
const planas = plantillas.map(t => ({ id: t.id, nombre: t.nombre, error: t.r.error, jugadores: (t.r.athletes || []).flatMap(a => a.items || a).map(a => ({ id: a.id, n: a.displayName, pos: a.position?.abbreviation, dorsal: a.jersey, nac: a.dateOfBirth, les: a.injuries?.length || 0, estado: a.status?.type })) }));
console.log("partidos", partidos.length, "con error", partidos.filter(p => p.error).length, "| equipos", planas.length, "jugadores", planas.reduce((a, t) => a + t.jugadores.length, 0), "con lesión", planas.flatMap(t => t.jugadores).filter(j => j.les).length, "| injuries", JSON.stringify(lesiones).length);
writeFileSync("sondeo.json", JSON.stringify({ eventos, partidos, planas, lesiones }));
