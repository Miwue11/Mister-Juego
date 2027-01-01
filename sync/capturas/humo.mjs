// Prueba de humo de la app entera (dentro del emulador de Firebase, con datos inventados): dos móviles crean
// y se unen a una liga, la arrancan, eligen plantilla, el árbitro fija la jornada en directo y se recorren
// todas las secciones. Falla si hay errores de la página, desbordes a lo ancho o algo que no aparece.
// Deja capturas en capturas-humo/*.png (sin datos reales). Uso: emulators:exec "node humo.mjs".
import { spawn, spawnSync } from "node:child_process";
import { mkdirSync } from "node:fs";
import admin from "firebase-admin";
import { chromium } from "playwright";
import { sembrar } from "./sembrar.mjs";

const URL = "http://127.0.0.1:4173/";
const SALIDA = process.env.SALIDA || "capturas-humo";
const PROYECTO = "demo-liguilla";
const SECCIONES = ["inicio", "mercado", "equipo", "tabla", "jornada", "jugadores", "muro", "votos", "liga"];
const espera = ms => new Promise(r => setTimeout(r, ms));
const fallos = [];

// Apunta un fallo (no para: así se ven todos de una vez).
const fallo = txt => { fallos.push(txt); console.log("  ✗ " + txt); };
const bien = txt => console.log("  ✓ " + txt);

// Espera a que se cumpla algo (como mucho `max` ms): las máquinas de las pruebas a veces van muy lentas.
async function hasta(cumple, max = 20000) {
  for (const fin = Date.now() + max; Date.now() < fin; await espera(300)) if (await cumple()) return true;
  return false;
}

// Una pasada del árbitro contra el emulador.
function arbitro() {
  const r = spawnSync("node", ["arbitro.mjs"], { cwd: "..", encoding: "utf8", env: { ...process.env, GCLOUD_PROJECT: PROYECTO, GUARDIA_MIN: "0" } });
  const salida = (r.stdout + r.stderr).split("\n").filter(l => /^(—|Jornada|Equipos|Plantilla|Ligas)/.test(l));
  salida.forEach(l => console.log("    árbitro: " + l));
  if (r.status !== 0) fallo("el árbitro terminó con error");
}

// Un móvil (contexto de navegador propio) que anota los errores de la página.
async function movil(nombre) {
  const ctx = await navegador.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1 });
  const p = await ctx.newPage();
  p.on("pageerror", e => fallo(`${nombre}: error de la página: ${e.message.slice(0, 160)}`));
  await p.goto(URL);
  await p.evaluate(() => localStorage.setItem("cantalTutorial", "1"));
  await p.reload();
  await espera(2500);
  return p;
}

// Comprueba que no hay nada más ancho que la pantalla (salvo las tiras que se deslizan).
async function sinDesborde(p, donde) {
  const d = await p.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
  if (d > 1) fallo(`${donde}: desborda ${d}px a lo ancho`);
}

admin.initializeApp({ projectId: PROYECTO });
const db = admin.firestore();
await sembrar(db);
const servidor = spawn("npx", ["vite", "preview", "--port", "4173", "--strictPort", "--host", "127.0.0.1"], { cwd: process.env.RAIZ || "../..", stdio: "ignore" });
await espera(4000);
const navegador = await chromium.launch();
mkdirSync(SALIDA, { recursive: true });

try {
  console.log("Crear y unirse");
  const ana = await movil("Ana");
  await ana.getByRole("button", { name: /crear/i }).first().click();
  await ana.fill("#nl", "Liga de humo"); await ana.fill("#tn", "Ana"); await ana.fill("#pn", "123456");
  await ana.getByRole("button", { name: /Crear y obtener/ }).click(); await espera(2500);
  const codigo = await ana.evaluate(() => localStorage.getItem("ligaActual"));
  codigo?.length === 6 ? bien(`liga creada (${codigo})`) : fallo("no se creó la liga");
  const beto = await movil("Beto");
  await beto.getByRole("button", { name: /unirse/i }).first().click(); await espera(400);
  await beto.fill("#cod", codigo || ""); await espera(1500);
  await beto.fill("#tn2", "Beto"); await beto.fill("#pn2", "123456");
  await beto.getByRole("button", { name: /Unirme/ }).click(); await espera(2500);
  (await beto.locator(".codigo-card").count()) ? bien("Beto en la sala") : fallo("Beto no llegó a la sala");

  console.log("Arrancar");
  await ana.reload(); await espera(2500);
  await ana.getByRole("button", { name: /^Jugar$/ }).click(); await espera(500);
  await ana.getByRole("button", { name: /Empezamos/ }).click(); await espera(2000);
  // Las apps se cierran mientras el árbitro crea el mercado: con ellas escuchando, el emulador a veces se salta
  // ese aviso y la copia del móvil se queda con «no hay mercado» aunque se recargue.
  for (const p of [ana, beto]) await p.goto("about:blank");
  arbitro();
  for (const p of [ana, beto]) {
    await p.goto(URL); await espera(3000);
    await p.getByRole("radio").first().click(); await espera(300);
    await p.locator(".btn.confirma.cta").first().click(); await espera(2500);
  }
  arbitro();
  await db.doc(`ligas/${codigo}/juego/config`).update({ desdeJornada: 16 });
  arbitro();
  const jj = (await db.doc(`ligas/${codigo}/juegoJornadas/16`).get()).data();
  Object.keys(jj?.alineaciones || {}).length === 2 ? bien("jornada 16 con las 2 alineaciones fijadas") : fallo("el árbitro no fijó la jornada 16");

  console.log("Secciones");
  await ana.reload(); await espera(3500);
  for (const s of SECCIONES) {
    await ana.goto(`${URL}?tab=${s}`); await espera(2500);
    const titulo = await ana.locator(".app-header h1").innerText().catch(() => "");
    titulo ? bien(`${s}: «${titulo.trim()}»`) : fallo(`${s}: sin cabecera`);
    await sinDesborde(ana, s);
    if (s === "mercado" && !(await hasta(async () => (await ana.locator("button.fm-precio").count()) > 0))) fallo("mercado: no salen los jugadores a la venta");
    await ana.screenshot({ path: `${SALIDA}/${s}.png` });
  }

  console.log("Jornada en directo y botón atrás");
  await ana.goto(`${URL}?tab=equipo`); await espera(2500);
  const cajas = await ana.locator(".fc-v .ptsc").count();
  cajas > 0 ? bien(`Mi equipo enseña ${cajas} cajas de puntos en directo`) : fallo("Mi equipo no enseña puntos en directo");
  await ana.locator("nav").getByRole("button", { name: /Mercado/ }).first().click(); await espera(1200);
  await ana.goBack(); await espera(1200);
  /equipo/i.test(await ana.locator(".app-header h1").innerText()) ? bien("atrás vuelve a Mi equipo") : fallo("atrás no vuelve a la sección anterior");
  await ana.locator(".btn-ayuda").first().click().catch(() => {}); await espera(800);
  if (await ana.locator(".hoja").count()) {
    await ana.goBack(); await espera(800);
    (await ana.locator(".hoja").count()) ? fallo("atrás no cierra la hoja de ayuda") : bien("atrás cierra la hoja de ayuda");
  } else fallo("no se abrió la ayuda");

  console.log("Del partido al perfil del jugador y vuelta");
  await ana.goto(`${URL}?tab=inicio`); await espera(2500);
  await ana.locator(".prox-partido").first().click(); await espera(800);
  await ana.locator(".hoja").getByText("Alineaciones", { exact: true }).click(); await espera(500);
  for (const [como, volver] of [["la flecha", () => ana.locator(".pj-volver").click()], ["atrás del móvil", () => ana.goBack()]]) {
    await ana.locator(".hoja .campo button.ficha-c:not(.vacio)").first().click(); await espera(1500);
    const arriba = await ana.evaluate(() => !!document.elementFromPoint(innerWidth / 2, innerHeight / 2)?.closest(".pj"));
    arriba ? bien("el perfil se abre por encima del partido") : fallo("el perfil no queda encima del partido");
    await ana.screenshot({ path: `${SALIDA}/perfil-desde-partido.png` });
    await volver(); await espera(1200);
    const vuelto = !(await ana.locator(".pj").count()) && (await ana.locator(".hoja .campo").count()) === 1;
    vuelto ? bien(`con ${como} se vuelve a las alineaciones`) : fallo(`con ${como} no se vuelve al partido`);
    await ana.screenshot({ path: `${SALIDA}/vuelta-al-partido.png` });
  }
  await ana.goBack(); await espera(1200);
  !(await ana.locator(".hoja").count()) && /inicio/i.test(ana.url() + (await ana.locator(".app-header h1").innerText())) ? bien("otro atrás cierra el partido") : fallo("el partido no se cierra con atrás");

  console.log("Pujar desde la ficha del jugador");
  await ana.goto(`${URL}?tab=mercado`); await espera(3000);
  // Se apunta por qué no deja, en vez de callarlo.
  const porque = paso => e => console.log(`    ${paso}: ${e.message.split("\n")[0]}`);
  await ana.getByRole("button", { name: /Pujar/i }).first().click().catch(porque("abrir la puja"));
  await ana.locator(".hoja .btn.confirma.cta").first().click({ timeout: 20000 }).catch(porque("confirmar la puja"));
  (await hasta(async () => (await db.collection(`ligas/${codigo}/juegoPujas`).get()).size > 0)) ? bien("la puja se guarda") : fallo("no deja pujar (la hoja no responde)");

  console.log("Cambiar el código de la liga");
  const antes = (await db.collection(`ligas/${codigo}/juegoFichajes`).get()).size;
  const cambio = spawnSync("node", ["cambiar-codigos.mjs", "cambiar"], { cwd: "..", encoding: "utf8", env: { ...process.env, GCLOUD_PROJECT: PROYECTO } });
  await espera(4000);
  const nuevo = (await db.collection("ligas").get()).docs[0]?.id;
  cambio.status === 0 && nuevo !== codigo ? bien("la liga tiene otro código") : fallo("no se cambió el código");
  new RegExp(`${codigo}|${nuevo}`).test(cambio.stdout + cambio.stderr) ? fallo("el código sale en el registro") : bien("el registro no enseña ningún código");
  (await db.collection(`ligas/${nuevo}/juegoFichajes`).get()).size === antes ? bien(`siguen los ${antes} fichajes`) : fallo("faltan fichajes");
  (await ana.evaluate(() => localStorage.getItem("ligaActual"))) === nuevo ? bien("la app abierta pasa sola al código nuevo") : fallo("la app abierta no sigue a la liga");
  await beto.goto(`${URL}?liga=${codigo}`); await espera(4000);
  (await beto.evaluate(() => localStorage.getItem("ligaActual"))) === nuevo ? bien("un aviso antiguo también lleva a la liga") : fallo("un aviso antiguo no encuentra la liga");
  const otro = await movil("Beto (otro móvil)");
  await otro.getByRole("button", { name: /unirse/i }).first().click(); await espera(400);
  await otro.fill("#cod", codigo); await espera(1500);
  (await otro.locator("#tn2").count()) && (await otro.getByRole("button", { name: /Unirme/ }).isEnabled().catch(() => false)) ? fallo("el código viejo todavía deja entrar") : bien("el código viejo ya no vale");
  await otro.fill("#cod", nuevo); await espera(1500);
  await otro.fill("#tn2", "Beto"); await otro.fill("#pn2", "123456");
  await otro.getByRole("button", { name: /Unirme|Entrar/ }).first().click(); await espera(3500);
  (await db.doc("ligas/" + nuevo).get()).data().miembros.Beto.uids.length === 2 ? bien("el PIN de siempre vale desde otro móvil") : fallo("el PIN no vale tras el cambio");
  arbitro();
} catch (e) {
  fallo("la prueba se cortó: " + e.message.split("\n")[0]);
} finally {
  await navegador.close();
  servidor.kill();
}
console.log(fallos.length ? `\n${fallos.length} fallos` : "\nTodo bien");
process.exit(fallos.length ? 1 : 0);
