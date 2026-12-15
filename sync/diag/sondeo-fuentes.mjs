// Solo lectura: remates de un partido de ESPN y ajuste de un xG logístico (distancia, ángulo, cabeza) con StatsBomb abierto. Sin secretos.
const UA = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36";
const RAW = "https://raw.githubusercontent.com/statsbomb/open-data/master/data";
const json = async (u, h) => { for (let i = 0; i < 3; i++) { try { const r = await fetch(u, { headers: h, signal: AbortSignal.timeout(40000) }); if (r.ok) return r.json(); } catch {} } return null; };

// ---- ESPN: remates con coordenadas
const s = await json("https://site.api.espn.com/apis/site/v2/sports/soccer/esp.1/summary?event=401882772", { "User-Agent": UA });
const tiros = s.commentary.filter(c => /shot|goal|penalty/.test(c.play?.type?.type || "") && c.play.fieldPositionX != null)
  .map(c => ({ t: c.time.displayValue, tipo: c.play.type.type, equipo: c.play.team?.displayName, x: c.play.fieldPositionX, y: c.play.fieldPositionY, x2: c.play.fieldPosition2X, y2: c.play.fieldPosition2Y, gy: c.play.goalPositionY, gol: !!c.play.scoringPlay, texto: c.text }));
console.log("TIROS:" + JSON.stringify(tiros));
console.log("TIPOS gol/propia:", JSON.stringify([...new Set(s.commentary.filter(c => /goal|own|penalty/.test(c.play?.type?.type || "")).map(c => c.play.type.type))]));

// ---- StatsBomb: ajuste logístico
const M = 105, W = 68, GW = 7.32;
const comps = (await json(`${RAW}/competitions.json`)).filter(c => /la liga/i.test(c.competition_name) && /^(2015|2016|2017|2018|2019|2020)\//.test(c.season_name));
const filas = [];
for (const c of comps) {
  const partidos = await json(`${RAW}/matches/${c.competition_id}/${c.season_id}.json`) || [];
  for (let i = 0; i < partidos.length; i += 6) await Promise.all(partidos.slice(i, i + 6).map(async m => {
    const ev = await json(`${RAW}/events/${m.match_id}.json`); if (!ev) return;
    for (const e of ev) if (e.type.name === "Shot" && e.shot.type.name !== "Penalty" && e.shot.outcome.name !== "Own Goal" && e.location) {
      const x = e.location[0] * M / 120, y = e.location[1] * W / 80, dx = M - x, dy = y - W / 2;
      filas.push({ d: Math.hypot(dx, dy), a: Math.atan2(GW * dx, dx * dx + dy * dy - (GW / 2) ** 2), h: e.shot.body_part.name === "Head" ? 1 : 0, g: e.shot.outcome.name === "Goal" ? 1 : 0, sb: e.shot.statsbomb_xg });
    }
  }));
}
const feat = f => [1, Math.log(Math.max(f.d, 1)), f.a > 0 ? f.a : 0, f.h];
let w = [0, 0, 0, 0];
const sig = z => 1 / (1 + Math.exp(-z));
for (let it = 0; it < 4000; it++) {
  const g = [0, 0, 0, 0];
  for (const f of filas) { const x = feat(f), p = sig(w.reduce((a, wi, i) => a + wi * x[i], 0)); for (let i = 0; i < 4; i++) g[i] += (p - f.g) * x[i]; }
  w = w.map((wi, i) => wi - 0.5 * g[i] / filas.length);
}
const pred = filas.map(f => sig(w.reduce((a, wi, i) => a + wi * feat(f)[i], 0)));
const n = filas.length, ll = -filas.reduce((a, f, i) => a + f.g * Math.log(pred[i]) + (1 - f.g) * Math.log(1 - pred[i]), 0) / n;
const llSb = -filas.reduce((a, f) => a + f.g * Math.log(f.sb) + (1 - f.g) * Math.log(1 - f.sb), 0) / n;
const corr = (() => { const mp = pred.reduce((a, b) => a + b, 0) / n, ms = filas.reduce((a, f) => a + f.sb, 0) / n; let c = 0, vp = 0, vs = 0; filas.forEach((f, i) => { c += (pred[i] - mp) * (f.sb - ms); vp += (pred[i] - mp) ** 2; vs += (f.sb - ms) ** 2; }); return c / Math.sqrt(vp * vs); })();
console.log("XG_AJUSTE:", JSON.stringify({ remates: n, goles: filas.reduce((a, f) => a + f.g, 0), coef: w, xgMedio: pred.reduce((a, b) => a + b, 0) / n, xgSbMedio: filas.reduce((a, f) => a + f.sb, 0) / n, logLoss: ll, logLossStatsBomb: llSb, correlacionConStatsBomb: corr }));
