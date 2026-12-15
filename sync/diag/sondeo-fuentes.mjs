// Sondeo de solo lectura (octava ronda): ¿trae Biwenger el desglose de estadísticas del puesto principal? Sin secretos.
const UA = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36";
const log = (...a) => console.log(...a);
const json = async u => { const r = await fetch(u, { headers: { "User-Agent": UA }, signal: AbortSignal.timeout(25000) }); return { r, c: r.ok ? await r.json() : null }; };
const { c: ronda } = await json("https://cf.biwenger.com/api/v2/rounds/la-liga/4914?lang=es&score=3");
const reps = ronda.data.games.flatMap(g => [...g.home.reports || [], ...g.away.reports || []]);
const sinAlt = reps.filter(p => !p.altPositions);
log("jugadores con report:", reps.length, "| sin altPositions:", sinAlt.length, "| ejemplo sin alt:", JSON.stringify(sinAlt[0]).slice(0, 500));
const conAlt = reps.find(p => p.altPositions);
const slug = conAlt.player.slug, sl2 = sinAlt.find(p => p.points)?.player.slug;
for (const s of [slug, sl2]) for (const sc of [3]) {
  const { r, c } = await json(`https://cf.biwenger.com/api/v2/players/la-liga/${s}?lang=es&score=${sc}&fields=reports`);
  const d = c?.data; const rep = d?.reports;
  log(`\njugador ${s} score=${sc}`, r.status, "claves:", Object.keys(d || {}).join(","), "| reports:", Array.isArray(rep) ? rep.length : typeof rep);
  log(JSON.stringify(Array.isArray(rep) ? rep.slice(-2) : rep).slice(0, 1500));
}
log("\nclaves de game:", Object.keys(ronda.data.games[0]).join(","), "| claves de home:", Object.keys(ronda.data.games[0].home).join(","));
