// Genera los iconos de la app (torre de focos en L) en public/: 180, 192 y 512 px, y uno «maskable» con
// margen para Android. Se lanza a mano con Playwright: node scripts/iconos-app.cjs
const { chromium } = require("playwright");
const path = require("path");

const T = "#f2ead6", V = "#22472a", V2 = "#2a5432", C = "#e38a45", K = "#1a1008";
const LAMPARAS = [20, 27].flatMap(y => [29, 40, 51].map(x => `<rect x="${x}" y="${y}" width="6" height="5" fill="${V}"/>`)).join("");
const TORRE = `<g fill="${T}"><rect x="38" y="22" width="10" height="80"/><rect x="38" y="92" width="58" height="10"/><rect x="26" y="16" width="34" height="20" rx="2"/></g>${LAMPARAS}<circle cx="78" cy="76" r="15" fill="${T}"/><path d="M78 69.7l6 4.4-2.3 7.2h-7.4l-2.3-7.2z" fill="${K}"/>`;

// SVG del icono cuadrado; escala < 1 deja margen alrededor de la L.
const icono = (escala = 1) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120"><rect width="120" height="120" fill="${V}"/><rect x="44" width="22" height="120" fill="${V2}"/><rect x="88" width="22" height="120" fill="${V2}"/><rect y="106" width="120" height="14" fill="${C}"/><g transform="translate(60 58) scale(${escala}) translate(-61 -59)">${TORRE}</g></svg>`;

const SALIDAS = [["liguilla-v3-180.png", 180, 1], ["liguilla-v3-192.png", 192, 1], ["liguilla-v3-512.png", 512, 1], ["liguilla-v3-mask-512.png", 512, 0.72]];

(async () => {
  const b = await chromium.launch();
  const pg = await b.newPage();
  for (const [nombre, t, esc] of SALIDAS) {
    await pg.setViewportSize({ width: t, height: t });
    await pg.setContent(`<style>*{margin:0}svg{display:block;width:${t}px;height:${t}px}</style>${icono(esc)}`);
    await pg.screenshot({ path: path.join(__dirname, "..", "public", nombre) });
  }
  await b.close();
})();
