// Prueba de humo, datos: siembra en el emulador un LaLiga inventado (pool, equipos, calendario y jornadas,
// con la jornada 16 en directo). Nada sale de datos reales. Solo funciona contra el emulador.
import { poolPrueba } from "../seguridad/datos-prueba.mjs";

const H = 36e5, D = 864e5;
const EQUIPOS = Array.from({ length: 20 }, (_, i) => `Equipo ${String.fromCharCode(65 + i)}`);
const NOMBRES = ["Iker", "Pablo", "Sergio", "Hugo", "Dani", "Marcos", "Álex", "Raúl", "Óscar", "Javi"];
const APELLIDOS = ["García", "Martín", "López", "Sánchez", "Romero", "Navarro", "Torres", "Gil", "Ramos", "Blanco", "Molina"];

// Estados de los 10 partidos de la jornada n (16: a medias, con 2 en directo).
const estadosDe = n => (n < 16 ? Array(10).fill("played") : n > 16 ? Array(10).fill("fixture")
  : ["played", "played", "played", "played", "live", "live", "fixture", "fixture", "fixture", "fixture"]);

// Un partido con sus jugadores puntuados si ya ha empezado.
function partido(n, k, base, estado, pool, ahora) {
  const local = ((k * 2 + n) % 20) + 1, visitante = ((k * 2 + 1 + n) % 20) + 1;
  const ts = estado === "played" ? Math.min(base + k * 2 * H, ahora - 3 * H) : estado === "live" ? ahora - 40 * 60e3 : Math.max(base + k * 2 * H, ahora + 2 * H);
  const jugadores = estado === "fixture" ? {} : Object.fromEntries([local, visitante].map(eq => [eq, pool.jugadores.filter(p => p.eq === eq)
    .map((p, i) => ({ id: p.id, pos: p.pos, jugado: true, vivo: estado === "live", pts: ((i * 7 + k + n) % 16) - 2 }))]));
  return { ts, estado, local, visitante, gl: estado === "fixture" ? null : k % 3, gv: estado === "fixture" ? null : (k + 1) % 3, jugadores };
}

// Escribe todo lo común que leen la app y el árbitro.
export async function sembrar(db, ahora = Date.now()) {
  if (!process.env.FIRESTORE_EMULATOR_HOST) throw new Error("solo contra el emulador");
  const pool = poolPrueba({ n: 400, semilla: 7 });
  pool.jugadores.forEach((p, i) => { p.n = `${NOMBRES[i % 10]} ${APELLIDOS[(i * 7) % 11]}`; });
  await db.doc("pool/actual").set(pool);
  await db.doc("jornada/laliga").set({ equipos: Object.fromEntries(EQUIPOS.map((n, i) => [i + 1, { nombre: n, escudo: null }])) });
  const cal = {};
  for (let n = 1; n <= 38; n++) {
    const base = ahora + (n - 16) * 7 * D - D * 0.5;
    const ps = estadosDe(n).map((e, k) => partido(n, k, base, e, pool, ahora));
    cal[n] = { partidos: ps.map(({ jugadores, ...r }) => r) };
    if (n >= 13 && n <= 16) await db.doc("jornadas/" + n).set({ numero: n, partidos: ps });
    if (n === 16) await db.doc("jornada/actual").set({ numero: 16, partidos: ps, actualizado: ahora });
  }
  await db.doc("jornada/calendario").set({ jornadas: cal });
  await db.doc("fotos/actual").set({ jugadores: {} });
}
