// Sondeo de solo lectura (novena ronda): claves de rawStats de Biwenger y stats de equipo. Sin secretos.
const UA = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36";
const log = (...a) => console.log(...a);
const json = async u => { const r = await fetch(u, { headers: { "User-Agent": UA }, signal: AbortSignal.timeout(25000) }); return r.ok ? r.json() : null; };
const ronda = (await json("https://cf.biwenger.com/api/v2/rounds/la-liga/4914?lang=es&score=3")).data;
log("home.stats ejemplo:", JSON.stringify(ronda.games[0].home.stats).slice(0, 900));
const reps = ronda.games.flatMap(g => [...g.home.reports || [], ...g.away.reports || []]);
const muestra = [...reps.filter(p => p.player.position === 1).slice(0, 6), ...reps.filter(p => p.player.position === 2).slice(0, 14), ...reps.filter(p => p.player.position === 3).slice(0, 10), ...reps.filter(p => p.player.position === 4).slice(0, 8)];
const claves = {}; const porPos = {};
for (const p of muestra) {
  const d = await json(`https://cf.biwenger.com/api/v2/players/la-liga/${p.player.slug}?lang=es&score=3&fields=reports`);
  const m = d?.data?.reports?.filter(x => x.match?.round?.id === 4914)[0];
  if (!m?.rawStats) continue;
  for (const k of Object.keys(m.rawStats)) { claves[k] = (claves[k] || 0) + 1; }
  (porPos[p.player.position] ||= []).push(Object.keys(m.rawStats).filter(k => !/^(score|pos|price|roundPhase|home|away|lost|tie|won|homeScore|awayScore)/.test(k)).join(","));
  await new Promise(r => setTimeout(r, 300));
}
log("jugadores muestreados:", muestra.length, "| claves de rawStats (veces):", JSON.stringify(claves));
for (const [pos, l] of Object.entries(porPos)) log("pos", pos, "→", [...new Set(l)].slice(0, 4).join(" || "));
