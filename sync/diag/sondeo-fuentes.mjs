// Sondeo de solo lectura (quinta ronda): datos de eventos y xG accesibles sin sesión. Sin secretos.
const UA = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36";
const log = (...a) => console.log(...a);
const pedir = async u => {
  const t = Date.now();
  const r = await fetch(u, { headers: { "User-Agent": UA }, signal: AbortSignal.timeout(25000) });
  const txt = await r.text();
  return { r, ms: Date.now() - t, txt };
};
const paso = async (n, f) => { try { await f(); } catch (e) { log(`ERROR ${n}:`, e.message); } };

await paso("estado", async () => {
  for (const u of [
    "https://understat.com/league/La_liga/2026", "https://fbref.com/en/comps/12/La-Liga-Stats",
    "https://www.fotmob.com/api/matchDetails?matchId=1", "https://api.sportmonks.com/v3/football/fixtures",
    "https://www.footballcritic.com/", "https://www.transfermarkt.es/laliga/startseite/wettbewerb/ES1",
    "https://www.sofascore.com/", "https://api.sofascore.app/api/v1/sport/football/events/live",
  ]) {
    try { const { r, ms, txt } = await pedir(u); log(r.status, ms + "ms", txt.length + "B", u, "|", txt.slice(0, 80).replace(/\s+/g, " ")); }
    catch (e) { log("ERR", u, e.message); }
  }
});

await paso("statsbomb", async () => {
  log("\n#### StatsBomb open-data");
  const { r, txt } = await pedir("https://raw.githubusercontent.com/statsbomb/open-data/master/data/competitions.json");
  const c = JSON.parse(txt);
  const liga = c.filter(x => /la liga/i.test(x.competition_name));
  log(r.status, "competiciones:", c.length, "| La Liga:", liga.map(x => `${x.season_name}(${x.season_id})`).join(", "));
  const s = liga[0];
  const { txt: m } = await pedir(`https://raw.githubusercontent.com/statsbomb/open-data/master/data/matches/${s.competition_id}/${s.season_id}.json`);
  const partidos = JSON.parse(m); log("partidos de", s.season_name, ":", partidos.length);
  const { txt: e, r: re } = await pedir(`https://raw.githubusercontent.com/statsbomb/open-data/master/data/events/${partidos[0].match_id}.json`);
  const ev = JSON.parse(e);
  const tipos = {}; ev.forEach(x => tipos[x.type.name] = (tipos[x.type.name] || 0) + 1);
  log("eventos:", ev.length, re.headers.get("content-length") || e.length + "B", "| tipos:", JSON.stringify(tipos));
  const pase = ev.find(x => x.type.name === "Pass"); log("pase:", JSON.stringify({ location: pase.location, fin: pase.pass.end_location, equipo: pase.team.name, jugador: pase.player.name, tiempo: pase.timestamp }));
  const tiro = ev.find(x => x.type.name === "Shot"); log("tiro xG:", tiro.shot.statsbomb_xg, JSON.stringify(tiro.location));
});

await paso("espn", async () => {
  log("\n#### ESPN: coordenadas y xG en el partido de ayer");
  const sb = JSON.parse((await pedir("https://site.api.espn.com/apis/site/v2/sports/soccer/esp.1/scoreboard")).txt);
  const id = sb.events[0].id;
  const s = JSON.parse((await pedir(`https://site.api.espn.com/apis/site/v2/sports/soccer/esp.1/summary?event=${id}`)).txt);
  const ke = s.keyEvents[0]; log("keyEvent claves:", Object.keys(ke).join(","));
  log("commentary[5]:", JSON.stringify(s.commentary[5]).slice(0, 700));
  const sh = s.commentary.find(x => /shot|remate|tiro/i.test(JSON.stringify(x.play || x.text || "")));
  log("commentary de tiro:", JSON.stringify(sh).slice(0, 900));
  log("boxscore.teams[0].statistics:", JSON.stringify(s.boxscore.teams[0].statistics.map(x => x.name)));
  log("roster stats nombres:", JSON.stringify([...new Set(s.rosters.flatMap(r => r.roster.flatMap(p => (p.stats || []).map(x => x.name))))]));
});
