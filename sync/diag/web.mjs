// Diagnóstico: descarga una página pública y enseña enlaces y trozos de HTML (para preparar el lector de notas).
const [url, patron = "/partidos/", buscar = "", antes = "600", despues = "2400"] = process.argv.slice(2);
const r = await fetch(url, { headers: { "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36", "Accept-Language": "es-ES,es;q=0.9" } });
const html = await r.text();
console.log("HTTP", r.status, "·", html.length, "caracteres");
const links = [...new Set([...html.matchAll(/href="([^"]+)"/g)].map(m => m[1]).filter(h => h.includes(patron)))];
console.log("ENLACES", links.length); links.slice(0, 40).forEach(l => console.log("  ", l));
if (buscar) {
  let i = html.indexOf(buscar), n = 0;
  while (i >= 0 && n < 3) { console.log("---- TROZO", n, "----\n" + html.slice(Math.max(0, i - +antes), i + +despues)); n++; i = html.indexOf(buscar, i + +despues + 1); }
}
