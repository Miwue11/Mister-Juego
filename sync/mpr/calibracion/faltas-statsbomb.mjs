// Referencia de faltas y tarjetas por titular y puesto en StatsBomb abierto (LaLiga 2015/16-2020/21), para calibrar los
// pesos de disciplina. Se lanza a mano desde un runner con red a raw.githubusercontent.com; no se usa en tiempo de ejecución.
const RAW = "https://raw.githubusercontent.com/statsbomb/open-data/master/data";
const json = async u => { for (let i = 0; i < 3; i++) { try { const r = await fetch(u, { signal: AbortSignal.timeout(40000) }); if (r.ok) return r.json(); } catch {} } return null; };
const grupo = p => /Goalkeeper/.test(p) ? "portero" : /Center Back/.test(p) ? "central" : /Back/.test(p) ? "lateral" : /Defensive Midfield/.test(p) ? "mediocentroDef" : /Attacking Midfield/.test(p) ? "mediapunta" : /Wing$|Left Midfield|Right Midfield/.test(p) ? "extremo" : /Midfield/.test(p) ? "mediocentro" : /Forward|Striker/.test(p) ? "delantero" : "otro";
const percentil = (a, q) => { const s = [...a].sort((x, y) => x - y); return s[Math.min(s.length - 1, Math.floor(q * s.length))]; };

const comps = (await json(`${RAW}/competitions.json`)).filter(c => /la liga/i.test(c.competition_name) && /^(2015|2016|2017|2018|2019|2020)\//.test(c.season_name));
const tabla = {};
for (const c of comps) {
  const partidos = await json(`${RAW}/matches/${c.competition_id}/${c.season_id}.json`) || [];
  for (let i = 0; i < partidos.length; i += 6) await Promise.all(partidos.slice(i, i + 6).map(async m => {
    const ev = await json(`${RAW}/events/${m.match_id}.json`); if (!ev) return;
    const por = new Map(ev.filter(e => e.type.name === "Starting XI").flatMap(e => e.tactics.lineup.map(l => [l.player.id, { g: grupo(l.position.name), f: 0, y: 0, r: 0 }])));
    for (const e of ev) {
      const p = e.player && por.get(e.player.id); if (!p) continue;
      const tarjeta = e.type.name === "Foul Committed" ? e.foul_committed?.card?.name : e.type.name === "Bad Behaviour" ? e.bad_behaviour?.card?.name : null;
      if (e.type.name === "Foul Committed") p.f++;
      if (tarjeta) tarjeta === "Yellow Card" ? p.y++ : p.r++;
    }
    for (const p of por.values()) { const t = (tabla[p.g] ||= { n: 0, f: [], y: 0, r: 0 }); t.n++; t.f.push(p.f); t.y += p.y; t.r += p.r; }
  }));
}
for (const [g, t] of Object.entries(tabla)) console.log(g.padEnd(15), "titulares", t.n, "| faltas media", (t.f.reduce((a, b) => a + b, 0) / t.n).toFixed(2), "p50", percentil(t.f, .5), "p90", percentil(t.f, .9), "| amarillas", (t.y / t.n).toFixed(3), "| rojas", (t.r / t.n).toFixed(4));
