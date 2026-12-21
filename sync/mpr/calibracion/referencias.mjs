// Referencias históricas por perfil para normalizar la creación del MPR completo (StatsBomb abierto, LaLiga 2015/16-2020/21).
// Por cada titular que jugó ≥ 60 min saca, por 90 minutos: xG propio sin penaltis, xA (xG de los remates que asistió con un pase),
// pases clave (remates sin penalti que asistió) y grandes ocasiones creadas (xG ≥ 0,20). El xG es el propio del MPR aplicado a las
// coordenadas de StatsBomb, para que ESPN y la referencia hablen el mismo idioma. Imprime 101 percentiles (0..100) por perfil y métrica.
// Se lanza a mano desde un runner con red a raw.githubusercontent.com; el resultado se copia a config/referencias-v1.json.
import { readFileSync } from "node:fs";
import { xgDeRemate } from "../modelos/xg.mjs";

const xgCfg = JSON.parse(readFileSync(new URL("../config/xg-v1.json", import.meta.url), "utf8"));
const RAW = "https://raw.githubusercontent.com/statsbomb/open-data/master/data";
const json = async u => { for (let i = 0; i < 3; i++) { try { const r = await fetch(u, { signal: AbortSignal.timeout(40000) }); if (r.ok) return r.json(); } catch {} } return null; };
const perfil = p => /Goalkeeper/.test(p) ? "portero" : /Center Back/.test(p) ? "central" : /Back/.test(p) ? "lateral" : /Defensive Midfield/.test(p) ? "mediocentroDefensivo" : /Attacking Midfield/.test(p) ? "mediapunta" : /Wing$|Left Midfield|Right Midfield/.test(p) ? "extremo" : /Midfield/.test(p) ? "mediocentro" : /Forward|Striker/.test(p) ? "delantero" : null;
const xgDe = e => xgDeRemate({ x: e.location[0] / 120 * 100, y: e.location[1] / 80 * 100, cabeza: e.shot.body_part.name === "Head" }, xgCfg);
const percentiles = a => { const s = [...a].sort((x, y) => x - y); return Array.from({ length: 101 }, (_, i) => Math.round(s[Math.min(s.length - 1, Math.floor(i / 100 * (s.length - 1) + 0.5))] * 1000) / 1000); };

const comps = (await json(`${RAW}/competitions.json`)).filter(c => /la liga/i.test(c.competition_name) && /^(2015|2016|2017|2018|2019|2020)\//.test(c.season_name));
const tabla = {};
for (const c of comps) {
  const partidos = await json(`${RAW}/matches/${c.competition_id}/${c.season_id}.json`) || [];
  for (let i = 0; i < partidos.length; i += 6) await Promise.all(partidos.slice(i, i + 6).map(async m => {
    const ev = await json(`${RAW}/events/${m.match_id}.json`); if (!ev) return;
    const fin = Math.max(90, ...ev.map(e => e.minute));
    const por = new Map(ev.filter(e => e.type.name === "Starting XI").flatMap(e => e.tactics.lineup.map(l => [l.player.id, { g: perfil(l.position.name), min: fin, xg: 0, xa: 0, pc: 0, oc: 0 }])));
    for (const e of ev) if (e.type.name === "Substitution" && por.has(e.player?.id)) por.get(e.player.id).min = e.minute;
    const pases = new Map(ev.filter(e => e.type.name === "Pass").map(e => [e.id, e.player?.id]));
    for (const e of ev) {
      if (e.type.name !== "Shot" || !e.location || e.shot.type.name === "Penalty" || e.shot.outcome.name === "Own Goal") continue;
      const xg = xgDe(e), tirador = por.get(e.player?.id), asistente = por.get(pases.get(e.shot.key_pass_id));
      if (tirador) tirador.xg += xg;
      if (asistente) { asistente.xa += xg; asistente.pc++; if (xg >= 0.2) asistente.oc++; }
    }
    for (const p of por.values()) {
      if (!p.g || p.g === "portero" || p.min < 60) continue;
      const t = (tabla[p.g] ||= { n: 0, xg: [], xa: [], pc: [], oc: [] }), k = 90 / p.min;
      t.n++; for (const m of ["xg", "xa", "pc", "oc"]) t[m].push(p[m] * k);
    }
  }));
}
const salida = Object.fromEntries(Object.entries(tabla).map(([g, t]) => [g, { n: t.n, xg: percentiles(t.xg), xa: percentiles(t.xa), pc: percentiles(t.pc), oc: percentiles(t.oc) }]));
console.log("REFERENCIAS:" + JSON.stringify(salida));
