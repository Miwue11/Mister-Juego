// Datos de prueba anónimos con la forma exacta que la app de cláusulas guarda en Firestore (docs/CONTRATO-DATOS.md):
// pool/actual y fichas/m{id}. Nombres, equipos y cifras inventados; sin dependencias y sin tocar datos reales.
// Uso: `import { poolPrueba, fichaPrueba } from "./datos-prueba.mjs"` en una prueba, o `node datos-prueba.mjs > pool.json`.

// Número repetible a partir de una semilla (para que los datos de prueba no cambien entre ejecuciones).
function aleatorio(semilla) {
  let s = semilla >>> 0;
  return () => ((s = (Math.imul(s, 1664525) + 1013904223) >>> 0) / 2 ** 32);
}

// Un jugador del pool con todos los campos del contrato; `i` fija su id, puesto y equipo.
function jugadorPrueba(i, azar) {
  const v = Math.round((500000 + azar() * 40e6) / 1000) * 1000;
  return {
    id: String(10000 + i), n: `Jugador ${i}`, eq: 1 + (i % 20), pos: 1 + (i % 4),
    f: null, esc: null,
    r: Array.from({ length: 5 }, () => (azar() < 0.2 ? null : Math.round(azar() * 14 - 2))),
    les: i % 17 === 0 ? "Lesionado" : null,
    v, vp: Math.round(v * (0.97 + azar() * 0.06) / 1000) * 1000, pts: Math.round(azar() * 90), avg: Math.round(azar() * 80) / 10
  };
}

// pool/actual: `n` jugadores inventados, con la `fuente` pedida («mister» o «futbolfantasy»).
export function poolPrueba({ n = 120, semilla = 1, fuente = "mister" } = {}) {
  const azar = aleatorio(semilla);
  return { jugadores: Array.from({ length: n }, (_, i) => jugadorPrueba(i + 1, azar)), fecha: Date.UTC(2026, 11, 7), fuente };
}

// fichas/m{id}: historial de `jornadas` jornadas, gráfica de valor y próximo partido de un jugador del pool.
export function fichaPrueba(p, { jornadas = 10, semilla = 1 } = {}) {
  const azar = aleatorio(semilla + Number(p.id));
  return {
    nombre: p.n, edad: 18 + Math.floor(azar() * 20), pais: null, altura: 165 + Math.floor(azar() * 30), equipo: p.eq, lesion: p.les,
    jornadas: Array.from({ length: jornadas }, (_, k) => ({ n: k + 1, pts: Math.round(azar() * 12 - 2), jugo: true, rival: 1 + Math.floor(azar() * 20) })),
    valores: Array.from({ length: 30 }, (_, k) => ({ f: `2026-11-${String(k % 28 + 1).padStart(2, "0")}`, v: p.v })),
    maximo: p.v, minimo: p.v, cambios: [], traspasos: [],
    proximo: { local: p.eq, visitante: 1 + Math.floor(azar() * 20), ts: Date.UTC(2026, 11, 14) },
    partidos: jornadas, goles: Math.floor(azar() * 8), tarjetas: Math.floor(azar() * 5), casa: null, fuera: null, sync: Date.UTC(2026, 11, 7)
  };
}

if (import.meta.url === `file://${process.argv[1]}`) console.log(JSON.stringify(poolPrueba(), null, 1));
