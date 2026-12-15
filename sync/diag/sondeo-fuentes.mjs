// Sondeo de solo lectura (sexta ronda): tipos de jugada y coordenadas de ESPN, y estructura pública de Understat. Sin secretos.
const UA = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36";
const log = (...a) => console.log(...a);
const pedir = async u => { const r = await fetch(u, { headers: { "User-Agent": UA }, signal: AbortSignal.timeout(25000) }); return { r, txt: await r.text() }; };
const paso = async (n, f) => { try { await f(); } catch (e) { log(`ERROR ${n}:`, e.message); } };

await paso("espn", async () => {
  log("#### ESPN jugadas");
  const sb = JSON.parse((await pedir("https://site.api.espn.com/apis/site/v2/sports/soccer/esp.1/scoreboard")).txt);
  const s = JSON.parse((await pedir(`https://site.api.espn.com/apis/site/v2/sports/soccer/esp.1/summary?event=${sb.events[0].id}`)).txt);
  const t = {}, conXY = {};
  for (const c of s.commentary) { const k = c.play?.type?.type || "sin-play"; t[k] = (t[k] || 0) + 1; if (c.play?.fieldPositionX != null) conXY[k] = (conXY[k] || 0) + 1; }
  log("jugadas:", s.commentary.length, "| tipos:", JSON.stringify(t));
  log("con coordenadas:", JSON.stringify(conXY));
  log("¿hay pases?:", Object.keys(t).filter(k => /pass|cross|tackle|intercept|recover|dribble|duel|clear/i.test(k)).join(",") || "no");
  log("fuentes:", JSON.stringify([...new Set(s.commentary.map(c => c.play?.source?.description))]));
  log("keyEvents tipos:", JSON.stringify([...new Set(s.keyEvents.map(k => k.type?.text))]));
  log("jugada gol:", JSON.stringify(s.commentary.find(c => c.play?.scoringPlay)?.play).slice(0, 700));
  log("rosters[0].roster[0] subbed:", JSON.stringify([s.rosters[0].roster.find(p => p.subbedOut)?.subbedOut, s.rosters[0].roster.find(p => p.subbedIn)?.subbedIn]));
});

await paso("understat", async () => {
  log("\n#### Understat");
  const { txt } = await pedir("https://understat.com/league/La_liga/2026");
  log("scripts de datos:", JSON.stringify([...txt.matchAll(/var (\w+)\s*=\s*JSON\.parse/g)].map(m => m[1])));
  const { r, txt: robots } = await pedir("https://understat.com/robots.txt"); log("robots.txt", r.status, robots.slice(0, 200).replace(/\s+/g, " "));
  const { r: r2, txt: api } = await pedir("https://understat.com/main/getPlayersStats/");
  log("getPlayersStats", r2.status, api.slice(0, 100));
});
