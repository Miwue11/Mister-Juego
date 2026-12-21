// Ajuste del xG propio con StatsBomb abierto (LaLiga 2015/16-2020/21, sin penaltis ni propias puertas).
// Se lanza a mano (necesita red a raw.githubusercontent.com, p. ej. desde un runner de Actions): imprime los coeficientes
// que van en config/xg-v1.json y su calidad (log-loss, correlación con el xG de StatsBomb). No se usa en tiempo de ejecución.
const RAW = "https://raw.githubusercontent.com/statsbomb/open-data/master/data";
const LARGO = 105, ANCHO = 68, PORTERIA = 7.32;
const json = async u => { for (let i = 0; i < 3; i++) { try { const r = await fetch(u, { signal: AbortSignal.timeout(40000) }); if (r.ok) return r.json(); } catch {} } return null; };
const sigmoide = z => 1 / (1 + Math.exp(-z));
const rasgos = f => [1, Math.log(Math.max(f.d, 1)), Math.max(f.a, 0), f.h];

async function remates() {
  const comps = (await json(`${RAW}/competitions.json`)).filter(c => /la liga/i.test(c.competition_name) && /^(2015|2016|2017|2018|2019|2020)\//.test(c.season_name));
  const filas = [];
  for (const c of comps) {
    const partidos = await json(`${RAW}/matches/${c.competition_id}/${c.season_id}.json`) || [];
    for (let i = 0; i < partidos.length; i += 6) await Promise.all(partidos.slice(i, i + 6).map(async m => {
      for (const e of (await json(`${RAW}/events/${m.match_id}.json`)) || []) {
        if (e.type.name !== "Shot" || e.shot.type.name === "Penalty" || e.shot.outcome.name === "Own Goal" || !e.location) continue;
        const dx = LARGO - e.location[0] * LARGO / 120, dy = e.location[1] * ANCHO / 80 - ANCHO / 2;
        filas.push({ d: Math.hypot(dx, dy), a: Math.atan2(PORTERIA * dx, dx * dx + dy * dy - (PORTERIA / 2) ** 2), h: e.shot.body_part.name === "Head" ? 1 : 0, g: e.shot.outcome.name === "Goal" ? 1 : 0, sb: e.shot.statsbomb_xg });
      }
    }));
  }
  return filas;
}

function ajustar(filas) {
  let w = [0, 0, 0, 0];
  for (let it = 0; it < 4000; it++) {
    const g = [0, 0, 0, 0];
    for (const f of filas) { const x = rasgos(f), p = sigmoide(w.reduce((a, wi, i) => a + wi * x[i], 0)); for (let i = 0; i < 4; i++) g[i] += (p - f.g) * x[i]; }
    w = w.map((wi, i) => wi - 0.5 * g[i] / filas.length);
  }
  return w;
}

const filas = await remates();
const w = ajustar(filas);
const pred = filas.map(f => sigmoide(w.reduce((a, wi, i) => a + wi * rasgos(f)[i], 0)));
const logLoss = (p, i) => -(filas[i].g * Math.log(p) + (1 - filas[i].g) * Math.log(1 - p));
console.log(JSON.stringify({ remates: filas.length, goles: filas.reduce((a, f) => a + f.g, 0), coeficientes: w,
  logLoss: pred.reduce((a, p, i) => a + logLoss(p, i), 0) / filas.length, logLossStatsBomb: filas.reduce((a, f, i) => a + logLoss(f.sb, i), 0) / filas.length }));
