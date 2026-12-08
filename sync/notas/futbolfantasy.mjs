// Lectura de FutbolFantasy: descarga y análisis del calendario y de la página de cada partido (solo páginas públicas).
//   marca → «Fantasy Marca Cronistas», as → «Biwenger Picas» (ajustado con «Mister Mixto», ver asDeMister), md → «Mister Cronistas MD», sofascore → «Mister Sofascore».
export const BASE = "https://www.futbolfantasy.com";
export const CALENDARIO = BASE + "/laliga/calendario";
const JUEGO = { marca: "cronistas-marca", as: "modo-picas", md: "mister-cronistas-md", sofascore: "mister-sofascore", mixto: "mister-mixto", mixto2: "mister-mixto-2" };
const HEADERS = {
  "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36",
  "Accept-Language": "es-ES,es;q=0.9"
};

const decode = s => String(s || "").replace(/&#0?39;/g, "'").replace(/&amp;/g, "&").replace(/&quot;/g, '"').trim();
export const norm = s => decode(s).normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().replace(/[^a-z0-9 ]+/g, " ").replace(/\s+/g, " ").trim();

export async function bajar(url) {
  const r = await fetch(url, { headers: HEADERS, signal: AbortSignal.timeout(20000) });
  if (!r.ok) throw new Error(`${url} → HTTP ${r.status}`);
  return r.text();
}

// Partidos de una jornada en el calendario: [{ url, id, terminado }]
export function partidosDeJornada(html, n) {
  const ini = html.indexOf(`<h3 class="title col-12">Jornada ${n}</h3>`);
  if (ini < 0) return [];
  const fin = html.indexOf(`<h3 class="title col-12">Jornada ${n + 1}</h3>`, ini);
  const trozo = html.slice(ini, fin > 0 ? fin : undefined);
  return [...trozo.matchAll(/<a href="(https:\/\/www\.futbolfantasy\.com\/partidos\/(\d+)-[^"]+)" class="partido([^"]*)"/g)]
    .map(m => ({ url: m[1], id: m[2], terminado: /terminado/.test(m[3]) }));
}

// Jugadores de la página de un partido: [{ slug, nombre, corto, notas: { marca, as, md, sofascore } }]
export function jugadoresDePartido(html) {
  const out = new Map();
  const SEP = '<a class="juggador ';
  const trozos = html.split(SEP);
  let pos = trozos[0].length;
  for (const t of trozos.slice(1)) {
    const inicio = pos;
    pos += SEP.length + t.length;
    const slug = (t.match(/href="https:\/\/www\.futbolfantasy\.com\/jugadores\/([^/"]+)/) || [])[1];
    if (!slug) continue;
    const corto = decode((t.match(/<span class="truncate-name[^"]*">([^<]+)<\/span>/) || [])[1]);
    // El nombre completo va en el alt de la foto, justo antes.
    const antes = html.slice(Math.max(0, inicio - 4000), inicio);
    const alts = [...antes.matchAll(/<img alt="([^"]+)"/g)];
    const nombre = decode(alts.length ? alts[alts.length - 1][1] : corto);
    // Foto de FutbolFantasy (la de esta temporada, con la camiseta actual): data-src de la foto justo antes.
    const fotos = [...antes.matchAll(/data-src="(https:\/\/media\.futbolfantasy\.com\/[^"]+\/jugadores\/ficha\/\d+\.(?:png|jpg|webp))"/g)];
    const foto = fotos.length ? fotos[fotos.length - 1][1] : null;
    const bloque = t;
    const notas = {};
    for (const [k, juego] of Object.entries(JUEGO)) {
      const m = bloque.match(new RegExp(`data-juego="${juego}" class="racha-box[^"]*">\\s*([^<]*?)\\s*</span>`));
      const v = m ? parseFloat(String(m[1]).replace(",", ".")) : NaN;
      if (Number.isFinite(v)) notas[k] = v;
    }
    const prev = out.get(slug);
    if (!prev || Object.keys(notas).length > Object.keys(prev.notas).length) out.set(slug, { slug, nombre, corto, notas, foto: foto || prev?.foto || null });
    else if (foto && !prev.foto) prev.foto = foto;
  }
  return [...out.values()];
}
