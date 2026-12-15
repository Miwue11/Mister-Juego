// Sondeo de solo lectura: forma de los datos públicos de ESPN, Biwenger y páginas de AS/Marca/MD. Sin secretos.
const UA = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36";
const get = async (u, tipo = "text") => {
  const t = Date.now();
  const r = await fetch(u, { headers: { "User-Agent": UA, "Accept-Language": "es-ES,es;q=0.9" }, signal: AbortSignal.timeout(25000) });
  const cuerpo = r.ok ? (tipo === "json" ? await r.json() : await r.text()) : null;
  return { r, cuerpo, ms: Date.now() - t };
};
const log = (...a) => console.log(...a);
const claves = (o, n = 40) => Object.keys(o || {}).slice(0, n).join(",");

async function espn() {
  log("\n#### ESPN");
  const { cuerpo: sb } = await get("https://site.api.espn.com/apis/site/v2/sports/soccer/esp.1/scoreboard", "json");
  log("eventos:", sb.events.length, sb.events.map(e => `${e.id}:${e.shortName}:${e.status.type.state}`).join(" | "));
  const ev = sb.events[0]; if (!ev) return;
  const { cuerpo: s, r } = await get(`https://site.api.espn.com/apis/site/v2/sports/soccer/esp.1/summary?event=${ev.id}`, "json");
  log("summary status", r.status, "claves:", claves(s));
  const ro = (s.rosters || [])[0];
  log("rosters[0] claves:", claves(ro), "| jugador:", JSON.stringify((ro?.roster || [])[0]).slice(0, 700));
  log("keyEvents:", (s.keyEvents || []).length, "commentary:", (s.commentary || []).length);
}

async function biwenger() {
  log("\n#### BIWENGER");
  const { cuerpo: d } = await get("https://cf.biwenger.com/api/v2/competitions/la-liga/data?lang=es&score=1", "json");
  const dd = d.data; log("data claves:", claves(dd), "| scores:", JSON.stringify(dd.scores));
  const jug = Object.values(dd.players || {}); log("jugadores:", jug.length, "| ejemplo:", JSON.stringify(jug[0]).slice(0, 400));
  const ev = Object.values(dd.events || {}); log("events:", ev.length, "| ejemplo:", JSON.stringify(ev[0]).slice(0, 300));
  const id = jug.find(j => j.points > 0)?.slug || jug[0].slug;
  for (const sc of [1, 2, 5]) {
    const { r, cuerpo: p } = await get(`https://cf.biwenger.com/api/v2/players/la-liga/${id}?lang=es&score=${sc}&fields=*`, "json");
    log(`jugador ${id} score=${sc} →`, r.status, p ? JSON.stringify(p.data).slice(0, 900) : "");
  }
}

function grep(html, re, n = 8, ctx = 90) {
  const out = []; let m; const g = new RegExp(re, "gi");
  while ((m = g.exec(html)) && out.length < n) out.push(html.slice(Math.max(0, m.index - ctx), m.index + ctx).replace(/\s+/g, " "));
  return out;
}

async function rss(nombre, url, re) {
  log(`\n#### ${nombre} RSS`);
  const { cuerpo: x } = await get(url);
  const items = [...x.matchAll(/<item>([\s\S]*?)<\/item>/g)].map(m => m[1]);
  log("items:", items.length);
  const tit = i => (i.match(/<title>(?:<!\[CDATA\[)?([\s\S]*?)(?:\]\]>)?<\/title>/) || [])[1];
  const fecha = i => (i.match(/<pubDate>([^<]*)/) || [])[1];
  items.filter(i => re.test(tit(i) || "")).slice(0, 8).forEach(i => log(" -", fecha(i), "|", tit(i)));
  log("más reciente:", fecha(items[0]), "| más antiguo:", fecha(items[items.length - 1]));
}

async function pagina(nombre, url, patrones) {
  log(`\n#### ${nombre} ${url}`);
  const { cuerpo: h, r } = await get(url);
  log("status", r.status, "bytes", h?.length);
  for (const p of patrones) log(`  /${p}/ →`, JSON.stringify(grep(h, p, 4)));
}

const paso = async (f) => { try { await f(); } catch (e) { log("ERROR", e.message); } };
await paso(espn);
await paso(biwenger);
await paso(() => rss("MARCA", "https://e00-marca.uecdn.es/rss/futbol/primera-division.xml", /nota|puntu|valora|cronista|1x1|ficha/i));
await paso(() => rss("AS", "https://as.com/rss/futbol/primera.xml", /nota|puntu|valora|1x1|pica/i));
await paso(() => rss("MD", "https://www.mundodeportivo.com/rss/futbol/laliga.xml", /nota|puntu|valora|1x1/i));
await paso(() => pagina("AS calendario", "https://as.com/resultados/futbol/primera/calendario/", ["href=\"[^\"]*resultados/futbol/primera/[^\"]*\\d{4,}", "__NEXT_DATA__|application/json|ld\\+json"]));
await paso(() => pagina("MARCA calendario", "https://www.marca.com/futbol/primera-division/calendario.html", ["href=\"[^\"]*directo[^\"]*\"", "ficha|alineaciones"]));
