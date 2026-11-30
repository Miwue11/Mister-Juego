import { jugadoresDePartido, partidosDeJornada } from "../notas.mjs";
const h = { headers: { "User-Agent": "Mozilla/5.0 Chrome/131.0", "Accept-Language": "es-ES" } };
const cal = await (await fetch("https://www.futbolfantasy.com/laliga/calendario", h)).text();
console.log("J14:", JSON.stringify(partidosDeJornada(cal, 14)));
console.log("J15:", JSON.stringify(partidosDeJornada(cal, 15).slice(0, 3)));
const html = await (await fetch(process.argv[2] || "https://www.futbolfantasy.com/partidos/22559-betis-rayo", h)).text();
const js = jugadoresDePartido(html);
console.log("jugadores:", js.length);
for (const j of js) console.log(JSON.stringify(j));
