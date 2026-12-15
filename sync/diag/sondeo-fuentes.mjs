// Sondeo de solo lectura (séptima ronda): datos defensivos gratis: Biwenger score=3/7/6 y boxscore de ESPN. Sin secretos.
const UA = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36";
const log = (...a) => console.log(...a);
const json = async u => { const r = await fetch(u, { headers: { "User-Agent": UA }, signal: AbortSignal.timeout(25000) }); return { r, c: r.ok ? await r.json() : null }; };
const paso = async (n, f) => { try { await f(); } catch (e) { log(`ERROR ${n}:`, e.message); } };

await paso("biwenger", async () => {
  log("#### BIWENGER por tipo de puntuación");
  for (const sc of [3, 6, 7, 1]) {
    const { r, c } = await json(`https://cf.biwenger.com/api/v2/rounds/la-liga/4914?lang=es&score=${sc}`);
    if (!c) { log("score", sc, r.status); continue; }
    const reps = c.data.games.flatMap(g => [...g.home.reports || [], ...g.away.reports || []]);
    const desg = {}; let conAlt = 0;
    for (const p of reps) for (const a of Object.values(p.altPositions || {})) { conAlt++; for (const [k] of a.breakdown || []) { const t = String(k).replace(/^[-\d.,]+\s*/, ""); desg[t] = (desg[t] || 0) + 1; } }
    log(`score=${sc}: jugadores ${reps.length}, con altPositions ${conAlt}, etiquetas de desglose:`, JSON.stringify(desg).slice(0, 900));
    const ej = reps.find(p => p.points && p.altPositions); log("  ejemplo:", JSON.stringify(ej).slice(0, 700));
    const clave = Object.keys(reps[0] || {}); log("  claves de report:", clave.join(","));
  }
});

await paso("espn", async () => {
  log("\n#### ESPN boxscore");
  const sb = (await json("https://site.api.espn.com/apis/site/v2/sports/soccer/esp.1/scoreboard")).c;
  const s = (await json(`https://site.api.espn.com/apis/site/v2/sports/soccer/esp.1/summary?event=${sb.events[0].id}`)).c;
  log("boxscore claves:", Object.keys(s.boxscore).join(","), "| ¿players?:", !!s.boxscore.players);
  for (const t of s.boxscore.teams) log(t.team.displayName, JSON.stringify(Object.fromEntries(t.statistics.filter(x => /pass|tackle|intercept|clear|block|long|saves|cross/i.test(x.name)).map(x => [x.name, x.displayValue]))));
  const gk = s.rosters.flatMap(r => r.roster).find(p => p.position?.abbreviation === "G");
  log("portero stats:", JSON.stringify(gk.stats?.map(x => x.name + "=" + x.value)));
  const df = s.rosters[0].roster.find(p => /D/.test(p.position?.abbreviation || "") && p.starter);
  log("defensa", df.athlete.displayName, JSON.stringify(df.stats?.map(x => x.name + "=" + x.value)), "pos:", df.position?.abbreviation, "place:", df.formationPlace);
  log("formaciones:", s.rosters.map(r => r.formation).join(" | "));
});

await paso("espn-atleta", async () => {
  log("\n#### ESPN por atleta");
  for (const u of [
    "https://site.web.api.espn.com/apis/common/v3/sports/soccer/esp.1/athletes/307419/stats",
    "https://site.web.api.espn.com/apis/common/v3/sports/soccer/esp.1/athletes/307419/gamelog",
    "https://sports.core.api.espn.com/v2/sports/soccer/leagues/esp.1/seasons/2026/athletes/307419/statistics/0",
  ]) { try { const { r, c } = await json(u); log(r.status, u.split("/").slice(-3).join("/"), c ? JSON.stringify(c).slice(0, 500) : ""); } catch (e) { log("ERR", u, e.message); } }
});
