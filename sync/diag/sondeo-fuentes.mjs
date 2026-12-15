// Sondeo de solo lectura (tercera ronda): Biwenger por jugador, estadísticas de ESPN y titulares de feeds. Sin secretos.
const UA = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36";
const get = async (u, tipo = "json") => {
  const t = Date.now();
  const r = await fetch(u, { headers: { "User-Agent": UA, "Accept-Language": "es-ES,es;q=0.9" }, signal: AbortSignal.timeout(25000) });
  return { r, ms: Date.now() - t, cuerpo: r.ok ? (tipo === "json" ? await r.json() : await r.text()) : null };
};
const log = (...a) => console.log(...a);
const paso = async (f) => { try { await f(); } catch (e) { log("ERROR", e.message); } };

await paso(async () => {
  log("#### BIWENGER");
  const { cuerpo: d } = await get("https://cf.biwenger.com/api/v2/competitions/la-liga/data?lang=es&score=1");
  const dd = d.data;
  log("season", JSON.stringify(dd.season), "| activeEvents", JSON.stringify(dd.activeEvents).slice(0, 300), "| update", dd.update, "| etag", dd.etag);
  const jug = Object.values(dd.players);
  const j = jug.find(x => x.points > 0);
  for (const u of [
    `https://cf.biwenger.com/api/v2/players/la-liga/${j.slug}?lang=es&score=1&fields=*`,
    `https://cf.biwenger.com/api/v2/players/la-liga/${j.slug}?lang=es&score=2&fields=*`,
    `https://cf.biwenger.com/api/v2/players/la-liga/${j.slug}?lang=es&fields=reports,prices`,
    `https://cf.biwenger.com/api/v2/rounds/la-liga?lang=es`,
    `https://cf.biwenger.com/api/v2/rounds/la-liga/current?lang=es`,
  ]) {
    const { r, ms, cuerpo } = await get(u);
    log("\n", u.replace("https://cf.biwenger.com", ""), "→", r.status, ms + "ms", r.headers.get("cache-control"));
    if (cuerpo) log(JSON.stringify(cuerpo).slice(0, 1800));
  }
});

await paso(async () => {
  log("\n#### ESPN estadísticas por jugador");
  const { cuerpo: sb } = await get("https://site.api.espn.com/apis/site/v2/sports/soccer/esp.1/scoreboard");
  const { cuerpo: s } = await get(`https://site.api.espn.com/apis/site/v2/sports/soccer/esp.1/summary?event=${sb.events[0].id}`);
  const r0 = s.rosters[0].roster[3];
  log("stats de un jugador:", JSON.stringify(r0.stats?.map(x => x.name + "=" + x.value)), "| claves:", Object.keys(r0).join(","));
  log("subIn/out:", JSON.stringify(r0.subbedIn || r0.subbedOutFor || null));
});

await paso(async () => {
  log("\n#### Titulares de feeds con notas/valoraciones");
  for (const [n, u] of [["MARCA", "https://e00-marca.uecdn.es/rss/futbol/primera-division.xml"], ["AS", "https://as.com/rss/futbol/primera.xml"], ["MD", "https://www.mundodeportivo.com/rss/futbol/laliga.xml"]]) {
    const { cuerpo: x } = await get(u, "text");
    const t = [...x.matchAll(/<title>(?:<!\[CDATA\[)?([\s\S]*?)(?:\]\]>)?<\/title>/g)].map(m => m[1].trim());
    log(n, "titulares:", t.length, "| con nota/1x1/valoraci/puntuaci:", JSON.stringify(t.filter(a => /\bnotas?\b|1x1|valoraci|puntuaci|pica|calific/i.test(a)).slice(0, 8)));
  }
});
