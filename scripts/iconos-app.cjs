// Genera los iconos de la app (el foco mira: torre de focos en L) en public/: 180, 192 y 512 px, y uno «maskable» con
// margen para Android. Se lanza a mano con Playwright: node scripts/iconos-app.cjs
const { chromium } = require("playwright");
const path = require("path");

const T = "#f2ead6", V = "#22472a", HAZ = "#2a5432", C = "#e38a45", K = "#1a1008";
const LAMPARAS = [19, 32, 45].flatMap(x => [18, 29.5].map(y => `<rect x="${x}" y="${y}" width="8" height="8.5" rx="1" fill="${C}"/>`)).join("");
// El foco mira: haz de luz, poste y suelo en L, cabeza girada hacia el balón.
const MARCA = `<path d="M56 22 244 158 142 235 50 45z" fill="${HAZ}"/><path d="M24 40h15v51h63v16H24z" fill="${T}"/><g transform="rotate(20 36 30)"><rect x="14" y="13" width="44" height="30" rx="5" fill="${T}"/>${LAMPARAS}</g><circle cx="72" cy="73" r="18" fill="${T}"/><path transform="translate(72 73) scale(1.2)" d="M0 -6.3l6 4.4-2.3 7.2h-7.4l-2.3-7.2z" fill="${K}"/>`;

// SVG del icono cuadrado; escala < 1 deja margen alrededor de la marca.
const icono = (escala = 1) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120"><rect width="120" height="120" fill="${V}"/><g transform="translate(60 60) scale(${escala}) translate(-58 -60)">${MARCA}</g></svg>`;

const SALIDAS = [["liguilla-v4-180.png", 180, 1], ["liguilla-v4-192.png", 192, 1], ["liguilla-v4-512.png", 512, 1], ["liguilla-v4-mask-512.png", 512, 0.72]];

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
