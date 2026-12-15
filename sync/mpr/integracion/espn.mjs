// Descarga de datos públicos de ESPN (marcadores por día y resumen de un partido), con reintentos y tiempo máximo.
const BASE = "https://site.api.espn.com/apis/site/v2/sports/soccer/esp.1";
const CABECERAS = { "User-Agent": "Mozilla/5.0 (compatible; juego-privado)", "Accept-Language": "es-ES,es;q=0.9" };

async function bajarJson(url, intentos = 3) {
  let ultimo;
  for (let i = 0; i < intentos; i++) {
    try {
      const r = await fetch(url, { headers: CABECERAS, signal: AbortSignal.timeout(20000) });
      if (r.ok) return r.json();
      ultimo = new Error(`${url} → HTTP ${r.status}`);
    } catch (e) { ultimo = e; }
    await new Promise(r => setTimeout(r, 1500 * (i + 1)));
  }
  throw ultimo;
}

// Partidos de un día (YYYYMMDD): [{ id, estado: "pre"|"in"|"post", ts }].
export async function partidosDelDia(fecha) {
  const d = await bajarJson(`${BASE}/scoreboard?dates=${fecha}`);
  return (d.events || []).map(e => ({ id: String(e.id), estado: e.status?.type?.state, ts: Date.parse(e.date) }));
}

export const resumenDePartido = id => bajarJson(`${BASE}/summary?event=${id}`);
