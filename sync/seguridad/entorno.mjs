// Montaje común de las pruebas en el emulador: liga de prueba, usuarios y ayudas.
import { readFileSync } from "node:fs";
import { createHash } from "node:crypto";
import { assertFails, assertSucceeds, initializeTestEnvironment } from "@firebase/rules-unit-testing";
import { doc, serverTimestamp, setDoc, writeBatch } from "firebase/firestore";

export const env = await initializeTestEnvironment({
  projectId: "demo-liguilla",
  firestore: { rules: readFileSync(new URL("../../firestore.rules", import.meta.url), "utf8"), host: "127.0.0.1", port: 8080 }
});

export const L = "ABC234";
export const sha = t => createHash("sha256").update(t).digest("hex");
export const pruebaPin = (c, n, pin) => sha(`liguilla|${c}|${n}|${pin}`);
export const huella = (c, n, pin) => sha(pruebaPin(c, n, pin));
export const P = p => `ligas/${L}/${p}`;
export const F7 = { id: 7, dueno: "Ana", compra: 1000000, fecha: 1, clausulaBase: 1500000, subidas: 0, invertido: 0, blindadoHasta: 0, cesion: null };
export const F9 = { id: 9, dueno: "Beto", compra: 2000000, fecha: 1, clausulaBase: 3000000, subidas: 1, invertido: 150000, blindadoHasta: 0, cesion: null };
export const sembrar = async () => {
  await env.clearFirestore();
  await env.withSecurityRulesDisabled(async ctx => {
    const db = ctx.firestore();
    await setDoc(doc(db, "ligas", L), {
      nombre: "Prueba", codigo: L, creador: "Ana", admins: ["Ana"], uids: ["ana", "ana2", "beto", "ceci"],
      miembros: { Ana: { uids: ["ana", "ana2"], admin: true, pin: true }, Beto: { uids: ["beto"], admin: false, pin: true }, Ceci: { uids: ["ceci"], admin: false } }
    });
    await setDoc(doc(db, P("claves/Ana")), { h: huella(L, "Ana", "1234"), creada: 1 });
    await setDoc(doc(db, P("claves/Beto")), { h: huella(L, "Beto", "4321"), creada: 1 });
    await setDoc(doc(db, P("juego/config")), { estado: "activa", saldoInicial: 50000000, ventaInmediata: true, ventaPct: 80, onceAuto: true });
    await setDoc(doc(db, P("juego/mercado")), { items: [] });
    await setDoc(doc(db, P("juego/valores")), { valor: { "7": 1000000, "9": 2000000 } });
    await setDoc(doc(db, P("juegoEquipos/Ana")), { inicio: "vacio", cambiosUsados: 0, alineacion: { titulares: [7], banquillo: [] } });
    await setDoc(doc(db, P("juegoSaldos/Ana")), { saldo: 50000000 });
    await setDoc(doc(db, P("juegoEquipos/Beto")), { inicio: "vacio", cambiosUsados: 0, alineacion: { titulares: [9], banquillo: [] } });
    await setDoc(doc(db, P("juegoSaldos/Beto")), { saldo: 50000000 });
    await setDoc(doc(db, P("juegoFichajes/7")), F7);
    await setDoc(doc(db, P("juegoFichajes/9")), F9);
    await setDoc(doc(db, P("juegoEventos/e1")), { tipo: "fichaje", ts: 1 });
    await setDoc(doc(db, P("juegoMovs/m1")), { member: "Ana", cantidad: -5, ts: 1 });
    await setDoc(doc(db, P("juegoPujas/Ana__5")), { member: "Ana", playerId: 5, cantidad: 1000000 });
    await setDoc(doc(db, P("juegoOfertas/o1")), { de: "Beto", a: "Ana", playerId: 7, cantidad: 3000000, estado: "pendiente", ts: 1 });
    await setDoc(doc(db, P("juegoCesiones/c1")), { de: "Ana", a: "Beto", playerId: 7, dias: 7, precio: 500000, estado: "pendiente", ts: 1 });
    await setDoc(doc(db, P("juegoPropuestas/p1")), { autor: "Ana", estado: "abierta", plazo: Date.now() + 864e5, votos: { Ana: true } });
    await setDoc(doc(db, P("juegoJornadas/5")), { alineaciones: { Ana: { titulares: [7] }, Beto: { titulares: [9] } }, fijas: { Ana: { titulares: [7] }, Beto: { titulares: [9] } }, cerrada: false });
    await setDoc(doc(db, P("juegoVentas/9")), { vendedor: "Beto", desde: 1 });
    await setDoc(doc(db, "pool/actual"), { jugadores: [] });
    await setDoc(doc(db, "usuarios/ana"), { ligas: [L] });
    await setDoc(doc(db, "jugadores/x"), { nombre: "x" });
    // Restos de la app de cláusulas retirada: los datos siguen, pero ningún móvil puede tocarlos.
    await setDoc(doc(db, "miembros/Ana"), { uid: "ana", desde: 1 });
    await setDoc(doc(db, "miembros/Beto"), { uid: null, desde: 1 });
    await setDoc(doc(db, "liga/amigos"), { uids: ["ana"] });
    await setDoc(doc(db, "mister/estado"), { ok: true });
    await setDoc(doc(db, "avisos/Ana"), { tokens: ["t"] });
  });
};

export const dbs = new Map();
export const como = uid => dbs.get(uid) || dbs.set(uid, (uid ? env.authenticatedContext(uid) : env.unauthenticatedContext()).firestore()).get(uid);
export const X = () => como("extrano"), A = () => como("ana"), B = () => como("beto"), C = () => como("ceci");
let ok = 0, mal = 0;
export async function prueba(nombre, debe, fn) {
  await sembrar();
  try {
    await (debe === "fallar" ? assertFails(fn()) : assertSucceeds(fn()));
    ok++; console.log(`  ✓ ${nombre}`);
  } catch (e) {
    mal++; console.log(`  ✗ ${nombre}  →  ${String(e.message || e).split("\n")[0]}`);
  }
}
// Una operación con dinero tal y como la hace la app: parte + equipos + fichaje en un lote.
export function lote(db, f) { const b = writeBatch(db); f(b, p => doc(db, P(p))); return b.commit(); }
export const parte = (d, id, datos) => [d("juegoOps/" + id), { ...datos, jugador: String(id), cuando: serverTimestamp() }];


// Cierra el emulador y sale con error si alguna prueba ha fallado.
export async function fin() {
  await env.cleanup();
  console.log(`\n${ok} bien, ${mal} mal`);
  process.exit(mal ? 1 : 0);
}
