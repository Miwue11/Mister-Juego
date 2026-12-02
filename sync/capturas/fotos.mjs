// Capturas, paso 2 (dentro del emulador de Firebase): siembra los datos copiados, abre la build de
// prueba en Chromium como el primer miembro de la liga y hace una captura de cada pantalla en varios
// tamaños (móvil pequeño, móvil, tablet, portátil y escritorio). Salen en capturas/*.png.
import { spawn } from "node:child_process";
import { mkdirSync, readFileSync } from "node:fs";
import admin from "firebase-admin";
import { chromium } from "playwright";

const LIGA = process.env.LIGA_PRUEBA || "K7KTZJ";
const URL = "http://127.0.0.1:4173/";
const TAMAÑOS = { movil360: [360, 740], movil414: [414, 896], tablet: [768, 1024], portatil: [1280, 800], escritorio: [1600, 960] };
const PANTALLAS = ["mercado", "equipo", "jornada", "jugadores", "liga"];
const SALIDA = process.env.SALIDA || "capturas";
const espera = ms => new Promise(r => setTimeout(r, ms));

admin.initializeApp({ projectId: "demo-liguilla" });
const db = admin.firestore();

// La build de prueba (dist) servida en local.
const servidor = spawn("npx", ["vite", "preview", "--port", "4173", "--strictPort", "--host", "127.0.0.1"], { cwd: process.env.RAIZ || "../..", stdio: "ignore" });
await espera(4000);

const navegador = await chromium.launch();
const pagina = await (await navegador.newContext({ viewport: { width: 414, height: 896 }, deviceScaleFactor: 1 })).newPage();
const errores = [];
pagina.on("pageerror", e => errores.push(e.message));
pagina.on("console", m => { if (m.type() === "error") errores.push("consola: " + m.text().slice(0, 200)); });
await pagina.goto(URL);
await pagina.waitForFunction(() => window.__uid, null, { timeout: 30000 });
const uid = await pagina.evaluate(() => window.__uid);

// Siembra: todos los documentos copiados, y este navegador como primer miembro de la liga.
const datos = JSON.parse(readFileSync(process.env.DATOS || "datos.json", "utf8"));
const ligaDoc = datos["ligas/" + LIGA];
const yo = Object.keys(ligaDoc.miembros)[0];
ligaDoc.miembros[yo].uids = [uid];
ligaDoc.uids = [...new Set([...(ligaDoc.uids || []), uid])];
for (const [ruta, d] of Object.entries(datos)) await db.doc(ruta).set(d);
await db.doc("usuarios/" + uid).set({ ligas: [LIGA] });
await pagina.evaluate(() => { localStorage.setItem("cantalTutorial", "1"); localStorage.setItem("tema", "dark"); });

mkdirSync(SALIDA, { recursive: true });
for (const [nombre, [w, h]] of Object.entries(TAMAÑOS)) {
  await pagina.setViewportSize({ width: w, height: h });
  for (const p of PANTALLAS) {
    await pagina.goto(`${URL}?liga=${LIGA}&tab=${p}`);
    await pagina.waitForSelector("nav, .bnav, .rail", { timeout: 20000 }).catch(() => {});
    await espera(2500);
    await pagina.screenshot({ path: `${SALIDA}/${nombre}-${p}.png` });
    // Comprobaciones que se leen en el registro: desbordes horizontales, qué navegación se ve y errores.
    const r = await pagina.evaluate(() => {
      const vis = sel => { const e = document.querySelector(sel); return !!e && getComputedStyle(e).display !== "none" && e.getBoundingClientRect().width > 0; };
      const anchos = [...document.querySelectorAll("main *, .wrap *")].filter(e => e.getBoundingClientRect().right > window.innerWidth + 1 && getComputedStyle(e).position !== "fixed")
        .filter(e => !e.closest(".tira, .chips, .tabs, .hist-bars, .gpts-row, .seg, .paletas"))
        .slice(0, 3).map(e => `${e.tagName.toLowerCase()}.${[...e.classList].join(".")}`);
      const texto = (document.querySelector("main")?.innerText || "").replace(/\s+/g, " ").slice(0, 140);
      return { texto, desborde: document.documentElement.scrollWidth - window.innerWidth, anchos, abajo: vis(".bnav"), lateral: vis(".rail"), hamburguesa: vis(".hamburguesa"), ancho: Math.round(document.querySelector(".wrap")?.getBoundingClientRect().width || 0) };
    });
    console.log(`${nombre} ${p}: desborde ${r.desborde}px${r.anchos.length ? " (" + r.anchos.join(", ") + ")" : ""} · contenido ${r.ancho}px · barra abajo ${r.abajo ? "sí" : "no"} · lateral ${r.lateral ? "sí" : "no"} · hamburguesa ${r.hamburguesa ? "sí" : "no"}`);
    if (nombre === "movil414") console.log("  pantalla:", r.texto);
    if (errores.length) { console.log("  errores:", errores.splice(0).join(" | ")); }
  }
}
console.log(`Capturas hechas como ${yo === Object.keys(ligaDoc.miembros)[0] ? "el primer miembro" : ""}`);
await navegador.close();
servidor.kill();
process.exit(0);
