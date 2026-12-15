// Sondeo de solo lectura (décima ronda): partido de ESPN reducido a lo necesario para las pruebas del bloque defensivo. Sin secretos.
const UA = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36";
const json = async u => (await fetch(u, { headers: { "User-Agent": UA }, signal: AbortSignal.timeout(25000) })).json();
const sb = await json("https://site.api.espn.com/apis/site/v2/sports/soccer/esp.1/scoreboard");
const ev = sb.events[0];
const s = await json(`https://site.api.espn.com/apis/site/v2/sports/soccer/esp.1/summary?event=${ev.id}`);
const plano = o => Object.fromEntries((o || []).map(x => [x.name, x.value]));
const out = {
  evento: ev.id, estado: ev.status.type.state, marcador: ev.competitions[0].competitors.map(c => [c.homeAway, c.team.displayName, c.score]),
  rosters: s.rosters.map(r => ({
    local: r.homeAway, equipo: r.team.displayName, formacion: r.formation,
    jugadores: r.roster.map(p => ({ id: p.athlete.id, nombre: p.athlete.displayName, pos: p.position?.abbreviation, titular: p.starter, lugar: p.formationPlace,
      entra: p.subbedIn, sale: p.subbedOut, stats: plano(p.stats) })),
  })),
  cambios: s.commentary.filter(c => c.play?.type?.type === "substitution").map(c => ({ t: c.time?.displayValue, texto: c.text, part: (c.play.participants || []).map(x => x.athlete?.displayName) })),
  tarjetas: s.commentary.filter(c => /card/.test(c.play?.type?.type || "")).map(c => ({ t: c.time?.displayValue, tipo: c.play.type.type, texto: c.text })),
  goles: s.commentary.filter(c => /goal|penalty/.test(c.play?.type?.type || "")).map(c => ({ t: c.time?.displayValue, tipo: c.play.type.type, texto: c.text })),
};
console.log("FIXTURE:" + JSON.stringify(out));
console.log("MUESTRA entra/sale:", JSON.stringify(s.rosters.flatMap(r => r.roster).filter(p => p.subbedIn || p.subbedOut).slice(0, 3).map(p => ({ n: p.athlete.displayName, entra: p.subbedIn, sale: p.subbedOut }))));
console.log("POSICIONES:", JSON.stringify([...new Set(s.rosters.flatMap(r => r.roster.map(p => p.position?.abbreviation)))]));
