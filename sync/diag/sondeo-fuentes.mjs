// Sondeo de solo lectura (cuarta ronda): rondas y partidos de Biwenger con notas AS y SofaScore. Sin secretos.
const UA = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36";
const get = async u => {
  const t = Date.now();
  const r = await fetch(u, { headers: { "User-Agent": UA, "Accept-Language": "es-ES,es;q=0.9" }, signal: AbortSignal.timeout(25000) });
  return { r, ms: Date.now() - t, c: r.ok ? await r.json() : null };
};
const log = (...a) => console.log(...a);
const claves = o => Object.keys(o || {}).join(",");
for (const u of [
  "https://cf.biwenger.com/api/v2/rounds/la-liga/4914?lang=es&score=1",
  "https://cf.biwenger.com/api/v2/rounds/la-liga/4914?lang=es&score=2",
  "https://cf.biwenger.com/api/v2/rounds/la-liga/4913?lang=es&score=1&fields=*",
  "https://cf.biwenger.com/api/v2/rounds/la-liga/4914?lang=es&score=1&fields=*",
]) {
  try {
    const { r, ms, c } = await get(u);
    log("\n", u.replace("https://cf.biwenger.com", ""), "→", r.status, ms + "ms", r.headers.get("cache-control"));
    if (!c) continue;
    const d = c.data; log("claves data:", claves(d), "| status:", d.status, "| start", d.start, "| end", d.end);
    const g = d.games || d.matches || [];
    log("partidos:", g.length, "| claves partido:", claves(g[0]));
    log("partido[0]:", JSON.stringify(g[0]).slice(0, 1500));
  } catch (e) { log("ERROR", u, e.message); }
}
