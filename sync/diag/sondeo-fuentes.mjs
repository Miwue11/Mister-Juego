// Calibración de solo lectura: faltas y tarjetas por titular y puesto en StatsBomb abierto (LaLiga 2015/16 a 2020/21). Sin secretos.
const RAW = "https://raw.githubusercontent.com/statsbomb/open-data/master/data";
const json = async u => { for (let i = 0; i < 3; i++) { try { const r = await fetch(u, { signal: AbortSignal.timeout(40000) }); if (r.ok) return r.json(); } catch {} } return null; };
const grupo = p => /Goalkeeper/.test(p) ? "portero" : /Center Back/.test(p) ? "central" : /Back/.test(p) ? "lateral" : /Defensive Midfield/.test(p) ? "mediocentroDef" : /Attacking Midfield/.test(p) ? "mediapunta" : /Wing$|Left Midfield|Right Midfield/.test(p) ? "extremo" : /Midfield/.test(p) ? "mediocentro" : /Forward|Striker/.test(p) ? "delantero" : "otro";
const comps = (await json(`${RAW}/competitions.json`)).filter(c => /la liga/i.test(c.competition_name) && /^(2015|2016|2017|2018|2019|2020)\//.test(c.season_name));
const tabla = {};
for (const c of comps) {
  const partidos = await json(`${RAW}/matches/${c.competition_id}/${c.season_id}.json`) || [];
  for (let i = 0; i < partidos.length; i += 6) {
    await Promise.all(partidos.slice(i, i + 6).map(async m => {
      const ev = await json(`${RAW}/events/${m.match_id}.json`); if (!ev) return;
      const once = ev.filter(e => e.type.name === "Starting XI").flatMap(e => e.tactics.lineup.map(l => ({ id: l.player.id, g: grupo(l.position.name) })));
      const por = new Map(once.map(o => [o.id, { g: o.g, f: 0, y: 0, r: 0 }]));
      for (const e of ev) {
        const p = e.player && por.get(e.player.id); if (!p) continue;
        if (e.type.name === "Foul Committed") { p.f++; const k = e.foul_committed?.card?.name; if (k === "Yellow Card") p.y++; else if (k) p.r++; }
        if (e.type.name === "Bad Behaviour") { const k = e.bad_behaviour?.card?.name; if (k === "Yellow Card") p.y++; else if (k) p.r++; }
      }
      for (const p of por.values()) { const t = (tabla[p.g] ||= { n: 0, f: [], y: 0, r: 0 }); t.n++; t.f.push(p.f); t.y += p.y; t.r += p.r; }
    }));
  }
}
const pct = (a, q) => { const s = [...a].sort((x, y) => x - y); return s[Math.min(s.length - 1, Math.floor(q * s.length))]; };
console.log("CALIBRACION temporadas:", comps.map(c => c.season_name).join(","));
for (const [g, t] of Object.entries(tabla)) console.log(g.padEnd(15), "titulares", t.n, "| faltas media", (t.f.reduce((a, b) => a + b, 0) / t.n).toFixed(2), "p50", pct(t.f, .5), "p75", pct(t.f, .75), "p90", pct(t.f, .9), "p97", pct(t.f, .97), "| amarillas/partido", (t.y / t.n).toFixed(3), "| rojas/partido", (t.r / t.n).toFixed(4));
