// TEMPORAL (VALOR-001): lee ESPN de la J1 a hoy, sin Firebase ni secretos, y lo deja comprimido en el registro (solo estadísticas públicas). No escribe en ningún otro sitio.
import { gzipSync } from "node:zlib";
import { cargarConfig } from "./mpr/config/cargar.mjs";
import { entradasDePartido } from "./mpr/proveedores/espn/entradas.mjs";
import { partidosDelDia, resumenDePartido } from "./mpr/integracion/espn.mjs";

const cfg = cargarConfig(), BASE = "https://site.api.espn.com/apis/site/v2/sports/soccer/esp.1";
const json = async u => { const r = await fetch(u, { signal: AbortSignal.timeout(20000) }); return r.ok ? r.json() : { error: r.status }; };
async function enTandas(lista, k, f) { const out = []; for (let i = 0; i < lista.length; i += k) out.push(...await Promise.all(lista.slice(i, i + k).map(f))); return out; }

const FECHAS = ["20260815", "20260816", "20260817", "20260819", "20260820", "20260821", "20260822", "20260823", "20260824", "20260825", "20260826", "20260827", "20260828", "20260829", "20260830", "20260831", "20260903", "20260904", "20260905", "20260906", "20260907", "20260911", "20260912", "20260913", "20260914", "20260915", "20260916", "20260917", "20260918", "20260919", "20260920", "20261009", "20261010", "20261011", "20261012", "20261016", "20261017", "20261018", "20261019", "20261021", "20261023", "20261024", "20261025", "20261026", "20261030", "20261031", "20261101", "20261102", "20261106", "20261107", "20261108", "20261120", "20261121", "20261122", "20261123", "20261127", "20261128", "20261129", "20261130", "20261204", "20261205", "20261206", "20261207", "20261209", "20261211", "20261212", "20261213", "20261214", "20261219", "20261220", "20261221"];
const eventos = (await enTandas(FECHAS, 5, partidosDelDia)).flat();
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
const z = gzipSync(JSON.stringify({ partidos, planas }), { level: 9 }).toString("base64");
for (let i = 0; i < z.length; i += 8000) console.log("DATO " + z.slice(i, i + 8000));
