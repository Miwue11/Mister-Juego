// Diagnóstico de solo lectura: estructura de la página pública de valores de Mister en FutbolFantasy
// (solo etiquetas, clases y atributos de las primeras filas, para escribir el lector). No usa ninguna sesión.
const URL = "https://www.futbolfantasy.com/analytics/mister/mercado";
const r = await fetch(URL, { headers: { "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36", "Accept-Language": "es-ES,es;q=0.9" } });
const html = await r.text();
console.log(`HTTP ${r.status} · ${html.length} caracteres`);
const i = html.indexOf("Sivera");
console.log("Primera aparición de un jugador en el carácter", i);
// Esqueleto de unos 3000 caracteres alrededor: texto acortado, etiquetas y atributos enteros.
const trozo = html.slice(Math.max(0, i - 2500), i + 2500).replace(/>([^<]{40,})</g, (m, t) => `>${t.slice(0, 40)}…<`);
console.log(trozo);
const datos = [...new Set([...html.matchAll(/data-([a-z-]+)=/g)].map(m => m[1]))];
console.log("Atributos data-*:", datos.join(", "));
console.log("Filas con data-valor:", (html.match(/data-valor=/g) || []).length, "· con data-nombre:", (html.match(/data-nombre=/g) || []).length);
