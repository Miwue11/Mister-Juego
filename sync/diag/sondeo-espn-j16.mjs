// Sondeo de solo lectura: inventario de tipos de jugada y participantes de los partidos de la J16 de ESPN. Sin secretos.
const UA = "Mozilla/5.0 (compatible; juego-privado)";
const json = async u => { for (let i = 0; i < 3; i++) { try { const r = await fetch(u, { headers: { "User-Agent": UA }, signal: AbortSignal.timeout(30000) }); if (r.ok) return r.json(); } catch {} } return null; };
const B = "https://site.api.espn.com/apis/site/v2/sports/soccer/esp.1";
const ids = new Set();
for (const d of ["20261211", "20261212", "20261213", "20261214"]) for (const e of (await json(`${B}/scoreboard?dates=${d}`))?.events || []) ids.add(e.id);
const tipos = {}, ej = {}; let asist = 0, tiros = 0, sinPart = 0, propia = 0; const textosEspeciales = [];
for (const id of ids) {
  const s = await json(`${B}/summary?event=${id}`); if (!s) continue;
  for (const c of s.commentary || []) {
    const t = c.play?.type?.type || "sin-play"; tipos[t] = (tipos[t] || 0) + 1;
    if (!ej[t] && c.play) ej[t] = { texto: c.text, participantes: (c.play.participants || []).map(p => [p.athlete?.displayName, p.type || p.role || null]), claves: Object.keys(c.play).join(",") };
    if (/^shot|goal$/.test(t)) { tiros++; if (/Assisted by/.test(c.text)) asist++; if (!(c.play.participants || []).length) sinPart++; }
    if (/penalty|own/i.test(c.text || "") && textosEspeciales.length < 14) textosEspeciales.push(`${t}: ${c.text}`);
  }
  propia += s.rosters.flatMap(r => r.roster).filter(p => (p.stats || []).some(x => x.name === "ownGoals" && x.value > 0)).length;
}
console.log("PARTIDOS:", ids.size, "| tiros:", tiros, "| con 'Assisted by':", asist, "| sin participantes:", sinPart, "| jugadores con propia puerta:", propia);
console.log("TIPOS:", JSON.stringify(tipos));
console.log("EJEMPLOS:", JSON.stringify(ej).slice(0, 6000));
console.log("ESPECIALES:", JSON.stringify(textosEspeciales));
