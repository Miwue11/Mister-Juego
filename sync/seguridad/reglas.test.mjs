// Pruebas de seguridad de las reglas de Firestore en el emulador.
// Intentan ataques típicos (leer o cambiar ligas ajenas, darse dinero, suplantar a otro…)
// y comprueban que el juego normal sigue funcionando.
import { readFileSync } from "node:fs";
import { createHash } from "node:crypto";
import { assertFails, assertSucceeds, initializeTestEnvironment } from "@firebase/rules-unit-testing";
import {
  arrayRemove, arrayUnion, collection, deleteDoc, doc, getDoc, getDocs, increment, query, serverTimestamp, setDoc, updateDoc, where, writeBatch
} from "firebase/firestore";

const env = await initializeTestEnvironment({
  projectId: "demo-liguilla",
  firestore: { rules: readFileSync(new URL("../../firestore.rules", import.meta.url), "utf8"), host: "127.0.0.1", port: 8080 }
});

const L = "ABC234";
const sha = t => createHash("sha256").update(t).digest("hex");
const pruebaPin = (c, n, pin) => sha(`liguilla|${c}|${n}|${pin}`);
const huella = (c, n, pin) => sha(pruebaPin(c, n, pin));
const P = p => `ligas/${L}/${p}`;
const F7 = { id: 7, dueno: "Ana", compra: 1000000, fecha: 1, clausulaBase: 1500000, subidas: 0, invertido: 0, blindadoHasta: 0, cesion: null };
const F9 = { id: 9, dueno: "Beto", compra: 2000000, fecha: 1, clausulaBase: 3000000, subidas: 1, invertido: 150000, blindadoHasta: 0, cesion: null };
const sembrar = async () => {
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
    await setDoc(doc(db, P("juegoPropuestas/p1")), { autor: "Ana", estado: "abierta", votos: { Ana: true } });
    await setDoc(doc(db, P("juegoJornadas/5")), { alineaciones: { Ana: { titulares: [7] }, Beto: { titulares: [9] } }, fijas: { Ana: { titulares: [7] }, Beto: { titulares: [9] } }, cerrada: false });
    await setDoc(doc(db, P("juegoVentas/9")), { vendedor: "Beto", desde: 1 });
    await setDoc(doc(db, "pool/actual"), { jugadores: [] });
    await setDoc(doc(db, "usuarios/ana"), { ligas: [L] });
    await setDoc(doc(db, "jugadores/x"), { nombre: "x" });
  });
};

const dbs = new Map();
const como = uid => dbs.get(uid) || dbs.set(uid, (uid ? env.authenticatedContext(uid) : env.unauthenticatedContext()).firestore()).get(uid);
const X = () => como("extrano"), A = () => como("ana"), B = () => como("beto"), C = () => como("ceci");
let ok = 0, mal = 0;
async function prueba(nombre, debe, fn) {
  await sembrar();
  try {
    await (debe === "fallar" ? assertFails(fn()) : assertSucceeds(fn()));
    ok++; console.log(`  ✓ ${nombre}`);
  } catch (e) {
    mal++; console.log(`  ✗ ${nombre}  →  ${String(e.message || e).split("\n")[0]}`);
  }
}
// Una operación con dinero tal y como la hace la app: parte + equipos + fichaje en un lote.
function lote(db, f) { const b = writeBatch(db); f(b, p => doc(db, P(p))); return b.commit(); }
const parte = (d, id, datos) => [d("juegoOps/" + id), { ...datos, jugador: String(id), cuando: serverTimestamp() }];

// ---- operaciones legítimas (las mismas cuentas que la app) ----
const subida = (db, precio = 75000, saldo = 50000000 - 75000) => lote(db, (b, d) => {
  b.update(d("juegoFichajes/7"), { subidas: 1, invertido: precio });
  b.set(d("juegoSaldos/Ana"), { saldo: saldo, op: "7" }, { merge: true });
  b.set(...parte(d, 7, { tipo: "subida", autor: "Ana", precio, delta: { Ana: -precio } }));
});
const venta = (db, precio = 800000) => lote(db, (b, d) => {
  b.delete(d("juegoFichajes/7"));
  b.set(d("juegoSaldos/Ana"), { saldo: 50000000 + precio, op: "7" }, { merge: true });
  b.update(d("juegoEquipos/Ana"), { alineacion: { titulares: [], banquillo: [] }, op: "7" });
  b.set(...parte(d, 7, { tipo: "venta", autor: "Ana", precio, delta: { Ana: precio } }));
});
const clausulazo = (db, precio = 1500000) => lote(db, (b, d) => {
  b.set(d("juegoFichajes/7"), { id: 7, dueno: "Beto", compra: precio, fecha: 2, clausulaBase: Math.round(Math.max(precio, 1000000) * 1.5), subidas: 0, invertido: 0, blindadoHasta: Date.now() + 864e5, cesion: null, origen: "clausulazo" });
  b.set(d("juegoSaldos/Beto"), { saldo: 50000000 - precio, op: "7" }, { merge: true });
  b.set(d("juegoSaldos/Ana"), { saldo: 50000000 + precio, op: "7" }, { merge: true });
  b.update(d("juegoEquipos/Ana"), { alineacion: { titulares: [], banquillo: [] }, op: "7" });
  b.set(...parte(d, 7, { tipo: "clausulazo", autor: "Beto", otro: "Ana", precio, delta: { Beto: -precio, Ana: precio } }));
});

console.log("\nAtaques que deben fallar");
await prueba("sin sesión no se lee nada", "fallar", () => getDoc(doc(como(null), "ligas", L)));
await prueba("un extraño no lee los equipos de una liga ajena", "fallar", () => getDoc(doc(X(), P("juegoEquipos/Ana"))));
await prueba("un extraño no lee el mercado de una liga ajena", "fallar", () => getDoc(doc(X(), P("juego/mercado"))));
await prueba("un extraño no se da dinero en una liga ajena", "fallar", () => updateDoc(doc(X(), P("juegoSaldos/Ana")), { saldo: 999e6 }));
await prueba("nadie puede listar todas las ligas", "fallar", () => getDocs(collection(X(), "ligas")));
await prueba("nadie escribe los datos comunes (pool)", "fallar", () => setDoc(doc(A(), "pool/actual"), { jugadores: [] }));
await prueba("nadie escribe las notas de jornada", "fallar", () => setDoc(doc(A(), "notas/j1"), { x: 1 }));
await prueba("un móvil no lee las ligas de otro", "fallar", () => getDoc(doc(X(), "usuarios/ana")));
await prueba("al unirse no se puede meter a otra persona", "fallar", () => updateDoc(doc(X(), "ligas", L), { "miembros.Dani": { uids: ["otro"] }, uids: arrayUnion("otro") }));
await prueba("al unirse no se pueden meter dos a la vez", "fallar", () => updateDoc(doc(X(), "ligas", L), { "miembros.Dani": { uids: ["extrano"] }, uids: arrayUnion("extrano", "otro") }));
await prueba("un miembro no echa a otro de la liga", "fallar", () => updateDoc(doc(B(), "ligas", L), { "miembros.Ana": { uids: [] }, uids: arrayRemove("ana", "ana2") }));
await prueba("un miembro no se hace admin", "fallar", () => updateDoc(doc(B(), "ligas", L), { admins: arrayUnion("Beto") }));
await prueba("al unirse no se cambia el nombre de la liga", "fallar", () => updateDoc(doc(X(), "ligas", L), { nombre: "Hackeada", "miembros.Dani": { uids: ["extrano"] }, uids: arrayUnion("extrano") }));
await prueba("crear una liga metiendo a otro móvil", "fallar", () => setDoc(doc(X(), "ligas", "ZZZ999"), { codigo: "ZZZ999", creador: "Yo", admins: ["Yo"], uids: ["extrano", "otro"], miembros: { Yo: { uids: ["extrano", "otro"] } } }));

console.log("\nTrampas con el dinero");
await prueba("darte dinero editando tu saldo", "fallar", () => updateDoc(doc(A(), P("juegoSaldos/Ana")), { saldo: 60000000 }));
await prueba("darte dinero con un parte inventado", "fallar", () => lote(A(), (b, d) => {
  b.set(d("juegoSaldos/Ana"), { saldo: 60000000, op: "7" }, { merge: true });
  b.set(...parte(d, 7, { tipo: "regalo", autor: "Ana", precio: 10000000, delta: { Ana: 10000000 } }));
}));
await prueba("vender a la máquina por más de lo que toca", "fallar", () => venta(A(), 5000000));
await prueba("vender a la máquina sin soltar al jugador", "fallar", () => lote(A(), (b, d) => {
  b.set(d("juegoSaldos/Ana"), { saldo: 50800000, op: "7" }, { merge: true });
  b.set(...parte(d, 7, { tipo: "venta", autor: "Ana", precio: 800000, delta: { Ana: 800000 } }));
}));
await prueba("vender a la máquina un jugador de otro", "fallar", () => lote(B(), (b, d) => {
  b.delete(d("juegoFichajes/7"));
  b.set(d("juegoSaldos/Beto"), { saldo: 50800000, op: "7" }, { merge: true });
  b.set(...parte(d, 7, { tipo: "venta", autor: "Beto", precio: 800000, delta: { Beto: 800000 } }));
}));
await prueba("subir la cláusula pagando menos", "fallar", () => subida(A(), 1000, 50000000 - 1000));
await prueba("subir la cláusula sin pagar", "fallar", () => lote(A(), (b, d) => {
  b.update(d("juegoFichajes/7"), { subidas: 1, invertido: 75000 });
  b.set(...parte(d, 7, { tipo: "subida", autor: "Ana", precio: 75000, delta: { Ana: -75000 } }));
}));
await prueba("subir la cláusula sin saldo (quedar en negativo)", "fallar", async () => {
  await env.withSecurityRulesDisabled(ctx => updateDoc(doc(ctx.firestore(), P("juegoSaldos/Ana")), { saldo: 1000 }));
  return subida(A(), 75000, 1000 - 75000);
});
await prueba("bajar una cláusula sin subidas", "fallar", () => lote(A(), (b, d) => {
  b.update(d("juegoFichajes/7"), { subidas: -1 });
  b.set(d("juegoSaldos/Ana"), { saldo: 50037500, op: "7" }, { merge: true });
  b.set(...parte(d, 7, { tipo: "bajada", autor: "Ana", precio: 37500, delta: { Ana: 37500 } }));
}));
await prueba("clausulazo pagando menos de la cláusula", "fallar", () => clausulazo(B(), 100000));
await prueba("clausulazo a un jugador blindado", "fallar", async () => {
  await env.withSecurityRulesDisabled(ctx => updateDoc(doc(ctx.firestore(), P("juegoFichajes/7")), { blindadoHasta: Date.now() + 864e5 }));
  return clausulazo(B());
});
await prueba("clausulazo en nombre de otro", "fallar", () => clausulazo(C()));
await prueba("quitarle dinero a un rival", "fallar", () => lote(B(), (b, d) => {
  b.set(d("juegoSaldos/Ana"), { saldo: 1, op: "9" }, { merge: true });
  b.set(...parte(d, 9, { tipo: "subida", autor: "Beto", precio: 600000, delta: { Beto: -600000 } }));
}));
await prueba("cambiar el dueño de un jugador sin parte", "fallar", () => updateDoc(doc(B(), P("juegoFichajes/7")), { dueno: "Beto" }));
await prueba("tocar el once de un rival sin parte", "fallar", () => updateDoc(doc(B(), P("juegoEquipos/Ana")), { alineacion: { titulares: [], banquillo: [] } }));
await prueba("aceptar una oferta sin pagar", "fallar", () => updateDoc(doc(A(), P("juegoOfertas/o1")), { estado: "aceptada", resuelta: 2 }));
await prueba("aceptar una oferta cobrando más", "fallar", () => lote(A(), (b, d) => {
  b.set(d("juegoFichajes/7"), { ...F7, dueno: "Beto", compra: 3000000, clausulaBase: 4500000, blindadoHasta: Date.now() });
  b.set(d("juegoSaldos/Ana"), { saldo: 60000000, op: "7" }, { merge: true });
  b.set(d("juegoSaldos/Beto"), { saldo: 47000000, op: "7" }, { merge: true });
  b.update(d("juegoOfertas/o1"), { estado: "aceptada", resuelta: 2 });
  b.set(...parte(d, 7, { tipo: "oferta", autor: "Ana", otro: "Beto", precio: 10000000, ref: "o1", delta: { Ana: 10000000, Beto: -3000000 } }));
}));
await prueba("aceptar tú la oferta que hiciste", "fallar", () => updateDoc(doc(B(), P("juegoOfertas/o1")), { estado: "rechazada", resuelta: 2 }));
await prueba("hacer una oferta en nombre de otro", "fallar", () => setDoc(doc(B(), P("juegoOfertas/o2")), { de: "Ceci", a: "Ana", playerId: 7, cantidad: 1, estado: "pendiente" }));
await prueba("crear tu equipo con más dinero", "fallar", () => {
  const db = C(); const b = writeBatch(db);
  b.set(doc(db, P("juegoSaldos/Ceci")), { saldo: 100000000 });
  b.set(doc(db, P("juegoEquipos/Ceci")), { inicio: "vacio", pideAleatorio: false, creado: 1, total: 0, jornadas: 0, cambiosUsados: 0, alineacion: { titulares: [], banquillo: [] } });
  return b.commit();
});
await prueba("crear tu equipo con jugadores ya puestos", "fallar", () => {
  const db = C(); const b = writeBatch(db);
  b.set(doc(db, P("juegoSaldos/Ceci")), { saldo: 50000000 });
  b.set(doc(db, P("juegoEquipos/Ceci")), { inicio: "vacio", pideAleatorio: false, creado: 1, total: 0, jornadas: 0, cambiosUsados: 0, alineacion: { titulares: [7], banquillo: [] } });
  return b.commit();
});
await prueba("darte puntos o jornadas", "fallar", () => updateDoc(doc(A(), P("juegoEquipos/Ana")), { total: 999 }));
await prueba("recuperar el comodín gastado", "fallar", async () => {
  await env.withSecurityRulesDisabled(ctx => updateDoc(doc(ctx.firestore(), P("juegoEquipos/Ana")), { cambiosUsados: 1 }));
  return updateDoc(doc(A(), P("juegoEquipos/Ana")), { cambiosUsados: 0 });
});
await prueba("poner en venta un jugador de otro", "fallar", () => setDoc(doc(B(), P("juegoVentas/7")), { vendedor: "Ana", desde: 1 }));
await prueba("escribir el mercado a mano", "fallar", () => setDoc(doc(A(), P("juego/mercado")), { items: [] }));
await prueba("cambiar los valores de los jugadores", "fallar", () => setDoc(doc(A(), P("juego/valores")), { valor: { "7": 99e6 } }));
await prueba("subir el % de venta inmediata con la liga en marcha", "fallar", () => setDoc(doc(A(), P("juego/config")), { ventaPct: 100, cambiadaPor: "Ana" }, { merge: true }));
await prueba("cambiar el saldo inicial", "fallar", () => setDoc(doc(A(), P("juego/config")), { saldoInicial: 999e6, cambiadaPor: "Ana" }, { merge: true }));
await prueba("cambiar opciones sin ser admin", "fallar", () => setDoc(doc(B(), P("juego/config")), { onceAuto: false, cambiadaPor: "Beto" }, { merge: true }));
await prueba("cambiar opciones diciendo ser el admin", "fallar", () => setDoc(doc(B(), P("juego/config")), { onceAuto: false, cambiadaPor: "Ana" }, { merge: true }));
await prueba("cerrar la liga sin ser admin", "fallar", () => setDoc(doc(B(), P("juego/config")), { estado: "espera", cerrada: 1, cerradaPor: "Beto" }, { merge: true }));

console.log("\nOtras trampas");
await prueba("un rival no cambia tu once con la jornada en marcha", "fallar", () => updateDoc(doc(B(), P("juegoJornadas/5")), { "alineaciones.Ana": { titulares: [] }, ultimoCambio: "Beto" }));
await prueba("nadie toca la copia fijada de la jornada", "fallar", () => updateDoc(doc(A(), P("juegoJornadas/5")), { "fijas.Ana": { titulares: [2] }, ultimoCambio: "Ana" }));
await prueba("votar en nombre de otro", "fallar", () => updateDoc(doc(B(), P("juegoPropuestas/p1")), { "votos.Ceci": true, ultimoVoto: "Beto" }));
await prueba("cambiar el voto de otro", "fallar", () => updateDoc(doc(B(), P("juegoPropuestas/p1")), { "votos.Ana": false, ultimoVoto: "Beto" }));
await prueba("un rival no puja en nombre de otro", "fallar", () => setDoc(doc(B(), P("juegoPujas/Ana__9")), { member: "Ana", playerId: 9, cantidad: 1 }));
await prueba("un rival no borra la puja de otro", "fallar", () => deleteDoc(doc(B(), P("juegoPujas/Ana__5"))));
await prueba("una puja no puede ser negativa", "fallar", () => setDoc(doc(B(), P("juegoPujas/Beto__5")), { member: "Beto", playerId: 5, cantidad: -5 }));
await prueba("no se borran eventos del tablón", "fallar", () => deleteDoc(doc(B(), P("juegoEventos/e1"))));
await prueba("no se cambian movimientos de dinero", "fallar", () => updateDoc(doc(A(), P("juegoMovs/m1")), { cantidad: 5e6 }));
await prueba("un extraño no crea invitaciones de una liga ajena", "fallar", () => setDoc(doc(X(), "invitaciones/abcdefghijklmnop1234"), { codigo: L, creada: 1 }));
await prueba("pedir ficha con datos raros", "fallar", () => setDoc(doc(X(), "fichasPedidas/123"), { ts: 1, hack: true }));
await prueba("mandar avisos haciéndote pasar por otro", "fallar", () => setDoc(doc(B(), P("juegoEventos/e9")), { tipo: "aviso", autor: "Ana", titulo: "Hola", texto: "x", para: ["Ceci"], ts: 1 }));
await prueba("avisos larguísimos o con enlaces en la pestaña", "fallar", () => setDoc(doc(B(), P("juegoEventos/e9")), { tipo: "aviso", autor: "Beto", titulo: "x".repeat(200), texto: "x", tab: "https://malo", ts: 1 }));
await prueba("colecciones desconocidas cerradas", "fallar", () => setDoc(doc(A(), "cualquiera/x"), { a: 1 }));

console.log("\nJuego normal que debe funcionar");
await prueba("leer el pool de jugadores", "pasar", () => getDoc(doc(X(), "pool/actual")));
await prueba("crear una liga sin PIN", "fallar", () => setDoc(doc(X(), "ligas", "QWE789"), { nombre: "Nueva", codigo: "QWE789", creador: "Yo", admins: ["Yo"], uids: ["extrano"], miembros: { Yo: { uids: ["extrano"], admin: true, pin: true } } }));
await prueba("crear una liga con su config", "pasar", () => {
  const db = X(), b = writeBatch(db);
  b.set(doc(db, "ligas", "QWE789"), { nombre: "Nueva", codigo: "QWE789", creador: "Yo", admins: ["Yo"], uids: ["extrano"], miembros: { Yo: { uids: ["extrano"], admin: true, pin: true } } });
  b.set(doc(db, "ligas/QWE789/claves/Yo"), { h: huella("QWE789", "Yo", "9999"), creada: serverTimestamp() });
  b.set(doc(db, "ligas/QWE789/juego/config"), { estado: "espera", desde: 1 });
  return b.commit();
});
await prueba("ver una liga sabiendo el código", "pasar", () => getDoc(doc(X(), "ligas", L)));
await prueba("unirse a una liga creando tu PIN", "pasar", () => {
  const b = writeBatch(X());
  b.update(doc(X(), "ligas", L), { "miembros.Dani": { uids: ["extrano"], admin: false, pin: true }, uids: arrayUnion("extrano"), acceso: "Dani" });
  b.set(doc(X(), P("claves/Dani")), { h: huella(L, "Dani", "5555"), creada: serverTimestamp() });
  return b.commit();
});
await prueba("entrar desde otro móvil con tu PIN", "pasar", async () => {
  await setDoc(doc(X(), P("intentos/Beto")), { uid: "extrano", prueba: pruebaPin(L, "Beto", "4321"), ts: serverTimestamp() });
  await updateDoc(doc(X(), "ligas", L), { "miembros.Beto.uids": arrayUnion("extrano"), uids: arrayUnion("extrano"), acceso: "Beto" });
});
await prueba("salir de la liga", "pasar", () => setDoc(doc(como("ana2"), "ligas", L), { miembros: { Ana: { uids: arrayRemove("ana2") } }, uids: arrayRemove("ana2"), acceso: "Ana" }, { merge: true }));
await prueba("poner tu PIN (jugador de antes del PIN)", "pasar", () => {
  const b = writeBatch(C());
  b.set(doc(C(), P("claves/Ceci")), { h: huella(L, "Ceci", "0000"), creada: serverTimestamp() });
  b.update(doc(C(), "ligas", L), { "miembros.Ceci.pin": true, acceso: "Ceci" });
  return b.commit();
});
await prueba("cambiar tu PIN", "pasar", () => {
  const b = writeBatch(B());
  b.set(doc(B(), P("claves/Beto")), { h: huella(L, "Beto", "7777"), creada: serverTimestamp() });
  b.update(doc(B(), "ligas", L), { "miembros.Beto.pin": true, acceso: "Beto" });
  return b.commit();
});
await prueba("el admin reinicia a quien olvidó el PIN y este vuelve con uno nuevo", "pasar", async () => {
  await updateDoc(doc(A(), "ligas", L), { "miembros.Beto.uids": [], "miembros.Beto.pin": false, uids: arrayRemove("beto"), acceso: "Beto", resetPor: "Ana" });
  const b = writeBatch(X());
  b.update(doc(X(), "ligas", L), { "miembros.Beto.uids": ["extrano"], "miembros.Beto.pin": true, uids: arrayUnion("extrano"), acceso: "Beto" });
  b.set(doc(X(), P("claves/Beto")), { h: huella(L, "Beto", "1111"), creada: serverTimestamp() });
  await b.commit();
});

// ---- PIN: ataques ----
await prueba("entrar como otro sin PIN", "fallar", () => updateDoc(doc(X(), "ligas", L), { "miembros.Beto.uids": arrayUnion("extrano"), uids: arrayUnion("extrano"), acceso: "Beto" }));
await prueba("entrar como otro con un PIN incorrecto", "fallar", async () => {
  await setDoc(doc(X(), P("intentos/Beto")), { uid: "extrano", prueba: pruebaPin(L, "Beto", "0000"), ts: serverTimestamp() });
  await updateDoc(doc(X(), "ligas", L), { "miembros.Beto.uids": arrayUnion("extrano"), uids: arrayUnion("extrano"), acceso: "Beto" });
});
await prueba("probar PINs seguidos (menos de 20 s)", "fallar", async () => {
  await setDoc(doc(X(), P("intentos/Beto")), { uid: "extrano", prueba: pruebaPin(L, "Beto", "0000"), ts: serverTimestamp() });
  await setDoc(doc(como("otro"), P("intentos/Beto")), { uid: "otro", prueba: pruebaPin(L, "Beto", "0001"), ts: serverTimestamp() });
});
await prueba("usar el intento con PIN bueno de otro móvil", "fallar", async () => {
  await setDoc(doc(como("otro"), P("intentos/Beto")), { uid: "otro", prueba: pruebaPin(L, "Beto", "4321"), ts: serverTimestamp() });
  await updateDoc(doc(X(), "ligas", L), { "miembros.Beto.uids": arrayUnion("extrano"), uids: arrayUnion("extrano"), acceso: "Beto" });
});
await prueba("leer el PIN de alguien", "fallar", () => getDoc(doc(B(), P("claves/Ana"))));
await prueba("leer el intento de alguien", "fallar", async () => {
  await setDoc(doc(X(), P("intentos/Beto")), { uid: "extrano", prueba: pruebaPin(L, "Beto", "0000"), ts: serverTimestamp() });
  await getDoc(doc(B(), P("intentos/Beto")));
});
await prueba("un miembro mete su móvil en la ficha de otro", "fallar", () => updateDoc(doc(C(), "ligas", L), { "miembros.Beto.uids": arrayUnion("ceci"), acceso: "Beto" }));
await prueba("un miembro mete su móvil en otro sin decir acceso", "fallar", () => updateDoc(doc(C(), "ligas", L), { "miembros.Beto.uids": arrayUnion("ceci") }));
await prueba("quedarse la ficha de alguien sin PIN poniéndole uno", "fallar", () => {
  const b = writeBatch(X());
  b.update(doc(X(), "ligas", L), { "miembros.Ceci.uids": arrayUnion("extrano"), "miembros.Ceci.pin": true, uids: arrayUnion("extrano"), acceso: "Ceci" });
  b.set(doc(X(), P("claves/Ceci")), { h: huella(L, "Ceci", "6666"), creada: serverTimestamp() });
  return b.commit();
});
await prueba("cambiar el PIN de otro", "fallar", () => setDoc(doc(B(), P("claves/Ana")), { h: huella(L, "Ana", "0000"), creada: serverTimestamp() }));
await prueba("unirse sin crear el PIN", "fallar", () => updateDoc(doc(X(), "ligas", L), { "miembros.Dani": { uids: ["extrano"], admin: false, pin: true }, uids: arrayUnion("extrano"), acceso: "Dani" }));
await prueba("unirse ya siendo admin", "fallar", () => {
  const b = writeBatch(X());
  b.update(doc(X(), "ligas", L), { "miembros.Dani": { uids: ["extrano"], admin: true, pin: true }, uids: arrayUnion("extrano"), acceso: "Dani" });
  b.set(doc(X(), P("claves/Dani")), { h: huella(L, "Dani", "5555"), creada: serverTimestamp() });
  return b.commit();
});
await prueba("alguien que no es admin reinicia a otro", "fallar", () => updateDoc(doc(B(), "ligas", L), { "miembros.Ana.uids": [], "miembros.Ana.pin": false, uids: arrayRemove("ana", "ana2"), acceso: "Ana", resetPor: "Ana" }));
await prueba("el admin reinicia a otro y se mete él en su ficha", "fallar", () => updateDoc(doc(A(), "ligas", L), { "miembros.Beto.uids": ["ana"], "miembros.Beto.pin": false, uids: arrayRemove("beto"), acceso: "Beto", resetPor: "Ana" }));
await prueba("tras un reinicio, volver sin poner PIN nuevo", "fallar", async () => {
  await updateDoc(doc(A(), "ligas", L), { "miembros.Beto.uids": [], "miembros.Beto.pin": false, uids: arrayRemove("beto"), acceso: "Beto", resetPor: "Ana" });
  await updateDoc(doc(X(), "ligas", L), { "miembros.Beto.uids": ["extrano"], "miembros.Beto.pin": true, uids: arrayUnion("extrano"), acceso: "Beto" });
});
await prueba("salir echando a la vez a otro móvil", "fallar", () => setDoc(doc(como("ana2"), "ligas", L), { miembros: { Ana: { uids: [] } }, uids: arrayRemove("ana", "ana2"), acceso: "Ana" }, { merge: true }));
await prueba("guardar la invitación de tu liga", "pasar", () => setDoc(doc(B(), "ligas", L), { invitacion: "abcdefghijklmnop1234" }, { merge: true }));
await prueba("empezar con plantilla vacía", "pasar", () => {
  const db = C(); const b = writeBatch(db);
  b.set(doc(db, P("juegoSaldos/Ceci")), { saldo: 50000000 });
  b.set(doc(db, P("juegoEquipos/Ceci")), { inicio: "vacio", pideAleatorio: false, creado: 1, total: 0, jornadas: 0, cambiosUsados: 0, alineacion: { formacion: "4-4-2", titulares: [], banquillo: [], capitan: null } });
  return b.commit();
});
await prueba("pedir plantilla aleatoria", "pasar", () => {
  const db = C(); const b = writeBatch(db);
  b.set(doc(db, P("juegoSaldos/Ceci")), { saldo: 50000000 });
  b.set(doc(db, P("juegoEquipos/Ceci")), { inicio: "aleatorio", pideAleatorio: true, creado: 1, total: 0, jornadas: 0, cambiosUsados: 0, alineacion: { formacion: "4-4-2", titulares: [], banquillo: [], capitan: null } });
  return b.commit();
});
await prueba("ver tu equipo y el de los rivales", "pasar", () => getDoc(doc(B(), P("juegoEquipos/Ana"))));
await prueba("cambiar tu alineación", "pasar", () => updateDoc(doc(como("ana2"), P("juegoEquipos/Ana")), { alineacion: { titulares: [], banquillo: [7] } }));
await prueba("subir la cláusula", "pasar", () => subida(A()));
await prueba("bajar la cláusula", "pasar", () => lote(B(), (b, d) => {
  b.update(d("juegoFichajes/9"), { subidas: 0, invertido: 0 });
  b.set(d("juegoSaldos/Beto"), { saldo: 50000000 + 75000, op: "9" }, { merge: true });
  b.set(...parte(d, 9, { tipo: "bajada", autor: "Beto", precio: 75000, delta: { Beto: 75000 } }));
}));
await prueba("vender a la máquina", "pasar", () => venta(A()));
await prueba("clausulazo", "pasar", () => clausulazo(B()));
await prueba("aceptar una oferta", "pasar", () => lote(A(), (b, d) => {
  b.set(d("juegoFichajes/7"), { ...F7, dueno: "Beto", compra: 3000000, clausulaBase: 4500000, blindadoHasta: Date.now() + 864e5, origen: "oferta" });
  b.set(d("juegoSaldos/Ana"), { saldo: 53000000, op: "7" }, { merge: true });
  b.update(d("juegoEquipos/Ana"), { alineacion: { titulares: [], banquillo: [] }, op: "7" });
  b.set(d("juegoSaldos/Beto"), { saldo: 47000000, op: "7" }, { merge: true });
  b.update(d("juegoOfertas/o1"), { estado: "aceptada", resuelta: 2 });
  b.set(...parte(d, 7, { tipo: "oferta", autor: "Ana", otro: "Beto", precio: 3000000, ref: "o1", delta: { Ana: 3000000, Beto: -3000000 } }));
}));
await prueba("aceptar una cesión", "pasar", () => lote(B(), (b, d) => {
  b.update(d("juegoFichajes/7"), { cesion: { a: "Beto", desde: 1, hasta: 2 } });
  b.set(d("juegoSaldos/Beto"), { saldo: 49500000, op: "7" }, { merge: true });
  b.set(d("juegoSaldos/Ana"), { saldo: 50500000, op: "7" }, { merge: true });
  b.update(d("juegoEquipos/Ana"), { alineacion: { titulares: [], banquillo: [] }, op: "7" });
  b.update(d("juegoCesiones/c1"), { estado: "aceptada", resuelta: 2 });
  b.set(...parte(d, 7, { tipo: "cesion", autor: "Beto", otro: "Ana", precio: 500000, ref: "c1", delta: { Beto: -500000, Ana: 500000 } }));
}));
await prueba("hacer, rechazar y cancelar ofertas", "pasar", async () => {
  await setDoc(doc(C(), P("juegoOfertas/o3")), { de: "Ceci", a: "Ana", playerId: 7, cantidad: 2000000, estado: "pendiente", ts: 1 });
  await updateDoc(doc(A(), P("juegoOfertas/o3")), { estado: "rechazada", resuelta: 2 });
  await updateDoc(doc(B(), P("juegoOfertas/o1")), { estado: "cancelada", resuelta: 2 });
});
await prueba("poner en venta, responder a la liga y quitarlo", "pasar", async () => {
  await setDoc(doc(A(), P("juegoVentas/7")), { vendedor: "Ana", desde: 1 });
  await updateDoc(doc(A(), P("juegoVentas/7")), { respuesta: { estado: "aceptada", ts: 2 } });
  await deleteDoc(doc(A(), P("juegoVentas/7")));
});
await prueba("pujar y quitar tu puja", "pasar", async () => {
  await setDoc(doc(B(), P("juegoPujas/Beto__5")), { member: "Beto", playerId: 5, cantidad: 2000000, ts: 1 });
  await deleteDoc(doc(B(), P("juegoPujas/Beto__5")));
});
await prueba("apuntar un movimiento y un evento", "pasar", async () => {
  await setDoc(doc(B(), P("juegoMovs/m2")), { member: "Beto", cantidad: -1, ts: 2 });
  await setDoc(doc(B(), P("juegoEventos/e2")), { tipo: "x", autor: "Beto", texto: "Beto ficha a X", titulo: "Fichaje", para: ["Ana"], tab: "equipo", ts: 2, publico: true, avisado: false });
});
await prueba("votar y proponer", "pasar", async () => {
  await updateDoc(doc(B(), P("juegoPropuestas/p1")), { "votos.Beto": false, ultimoVoto: "Beto" });
  await setDoc(doc(C(), P("juegoPropuestas/p2")), { autor: "Ceci", titulo: "x", estado: "abierta", votos: { Ceci: true }, creada: 1, plazo: 2 });
});
await prueba("el admin cambia opciones de juego", "pasar", () => setDoc(doc(A(), P("juego/config")), { onceAuto: false, cambiadaPor: "Ana" }, { merge: true }));
await prueba("el admin cierra la liga y la vuelve a arrancar", "pasar", async () => {
  await setDoc(doc(A(), P("juego/config")), { estado: "espera", cerrada: 1, cerradaPor: "Ana" }, { merge: true });
  await setDoc(doc(A(), P("juego/config")), { opciones: { ventaPct: 90 }, cambiadaPor: "Ana" }, { merge: true });
  await setDoc(doc(A(), P("juego/config")), { estado: "arrancar", arrancadaPor: "Ana", pedido: 2 }, { merge: true });
});
const comodin = db => lote(db, (b, d) => {
  b.update(d("juegoJornadas/5"), { "alineaciones.Ana": { titulares: [2] }, ultimoCambio: "Ana" });
  b.update(d("juegoEquipos/Ana"), { cambiosUsados: increment(1), cambio: { jornada: 5, sale: 7, entra: 2, ts: 1 } });
});
await prueba("usar tu comodín en la jornada", "pasar", () => comodin(A()));
await prueba("cambiar tu once en directo sin gastar comodín", "fallar", () => updateDoc(doc(A(), P("juegoJornadas/5")), { "alineaciones.Ana": { titulares: [2] }, ultimoCambio: "Ana" }));
await prueba("usar más comodines de los que tiene la liga", "fallar", async () => {
  await env.withSecurityRulesDisabled(ctx => updateDoc(doc(ctx.firestore(), P("juegoEquipos/Ana")), { cambiosUsados: 1 }));
  await comodin(A());
});
await prueba("liga con 2 comodines: usar el segundo", "pasar", async () => {
  await env.withSecurityRulesDisabled(async ctx => {
    await updateDoc(doc(ctx.firestore(), P("juegoEquipos/Ana")), { cambiosUsados: 1 });
    await updateDoc(doc(ctx.firestore(), P("juego/config")), { comodines: 2 });
  });
  await comodin(A());
});
// ---- Reglas a gusto del creador ----
const enEspera = () => env.withSecurityRulesDisabled(ctx => updateDoc(doc(ctx.firestore(), P("juego/config")), { estado: "espera" }));
await prueba("el admin elige las reglas antes de empezar", "pasar", async () => {
  await enEspera();
  await setDoc(doc(A(), P("juego/config")), { opciones: { saldoInicial: 100000000, cierreHora: 20, clausulaPct: 200, subidaPct: 25, premio1: 10000000, premioPaso: 1000000, premioMin: 3000000, premioIdeal: 500000, negativoCero: false, comodines: 3, clausulasEnJornada: true, ofertaHoras: 48 }, cambiadaPor: "Ana" }, { merge: true });
});
await prueba("reglas fuera de rango: saldo inicial de 1000 M", "fallar", async () => {
  await enEspera();
  await setDoc(doc(A(), P("juego/config")), { opciones: { saldoInicial: 1000000000 }, cambiadaPor: "Ana" }, { merge: true });
});
await prueba("reglas fuera de rango: cláusula al 1000 %", "fallar", async () => {
  await enEspera();
  await setDoc(doc(A(), P("juego/config")), { opciones: { clausulaPct: 1000 }, cambiadaPor: "Ana" }, { merge: true });
});
await prueba("un jugador que no es admin elige las reglas", "fallar", async () => {
  await enEspera();
  await setDoc(doc(B(), P("juego/config")), { opciones: { premio1: 20000000 }, cambiadaPor: "Beto" }, { merge: true });
});
await prueba("cambiar las reglas de dinero con la liga en marcha", "fallar", () => setDoc(doc(A(), P("juego/config")), { clausulaPct: 110, cambiadaPor: "Ana" }, { merge: true }));
const clausulaLiga = (precio, base) => lote(B(), (b, d) => {
  b.set(d("juegoFichajes/7"), { id: 7, dueno: "Beto", compra: precio, fecha: 2, clausulaBase: base, subidas: 0, invertido: 0, blindadoHasta: Date.now() + 864e5, cesion: null, origen: "clausulazo" });
  b.set(d("juegoSaldos/Beto"), { saldo: increment(-precio), op: "7" }, { merge: true });
  b.set(d("juegoSaldos/Ana"), { saldo: increment(precio), op: "7" }, { merge: true });
  b.update(d("juegoEquipos/Ana"), { alineacion: { titulares: [], banquillo: [] }, op: "7" });
  b.set(...parte(d, 7, { tipo: "clausulazo", autor: "Beto", otro: "Ana", precio, delta: { Beto: -precio, Ana: precio } }));
});
const clausula200 = () => env.withSecurityRulesDisabled(ctx => updateDoc(doc(ctx.firestore(), P("juego/config")), { clausulaPct: 200 }));
await prueba("liga con cláusula al 200 %: clausulazo al precio de la liga", "pasar", async () => { await clausula200(); await clausulaLiga(2000000, 4000000); });
await prueba("liga con cláusula al 200 %: pagar el precio de 150 %", "fallar", async () => { await clausula200(); await clausulaLiga(1500000, 3000000); });
await prueba("crear una invitación de tu liga y que otro la lea", "pasar", async () => {
  await setDoc(doc(B(), "invitaciones/abcdefghijklmnop1234"), { codigo: L, creada: 1 });
  await getDoc(doc(X(), "invitaciones/abcdefghijklmnop1234"));
});
await prueba("guardar tus avisos del móvil", "pasar", () => setDoc(doc(X(), "usuarios/extrano"), { tokens: ["t"] }, { merge: true }));
await prueba("pedir la ficha de un jugador", "pasar", () => setDoc(doc(X(), "fichasPedidas/123"), { ts: 1 }));
await prueba("app de cláusulas sigue funcionando", "pasar", () => setDoc(doc(A(), "jugadores/x"), { nombre: "y" }));

// ---- Dinero privado: nadie ve el saldo, los movimientos ni las pujas de otro ----
await prueba("leer el saldo de otro", "fallar", () => getDoc(doc(B(), P("juegoSaldos/Ana"))));
await prueba("el admin lee el saldo de otro", "fallar", () => getDoc(doc(A(), P("juegoSaldos/Beto"))));
await prueba("listar los saldos de todos", "fallar", () => getDocs(collection(A(), P("juegoSaldos"))));
await prueba("leer los movimientos de otro", "fallar", () => getDocs(query(collection(B(), P("juegoMovs")), where("member", "==", "Ana"))));
await prueba("listar todos los movimientos", "fallar", () => getDocs(collection(B(), P("juegoMovs"))));
await prueba("leer las pujas de otro", "fallar", () => getDoc(doc(B(), P("juegoPujas/Ana__5"))));
await prueba("listar todas las pujas", "fallar", () => getDocs(collection(B(), P("juegoPujas"))));
await prueba("leer los partes de dinero", "fallar", () => getDocs(collection(B(), P("juegoOps"))));
await prueba("crearte un saldo sin crear el equipo", "fallar", () => setDoc(doc(C(), P("juegoSaldos/Ceci")), { saldo: 50000000 }));
await prueba("crearte otra vez el saldo inicial con el equipo ya hecho", "fallar", async () => {
  await env.withSecurityRulesDisabled(ctx => setDoc(doc(ctx.firestore(), P("juegoEquipos/Ceci")), { inicio: "vacio", cambiosUsados: 0, alineacion: { titulares: [], banquillo: [] } }));
  await setDoc(doc(C(), P("juegoSaldos/Ceci")), { saldo: 50000000 });
});
await prueba("darle dinero a otro sin parte", "fallar", () => setDoc(doc(A(), P("juegoSaldos/Beto")), { saldo: increment(1000) }, { merge: true }));
await prueba("ver tu saldo", "pasar", () => getDoc(doc(como("ana2"), P("juegoSaldos/Ana"))));
await prueba("ver tus movimientos", "pasar", () => getDocs(query(collection(A(), P("juegoMovs")), where("member", "==", "Ana"))));
await prueba("ver tus pujas", "pasar", () => getDocs(query(collection(A(), P("juegoPujas")), where("member", "==", "Ana"))));
await prueba("clausulazo cobrando al otro sin ver su saldo", "pasar", () => lote(B(), (b, d) => {
  b.set(d("juegoFichajes/7"), { id: 7, dueno: "Beto", compra: 1500000, fecha: 2, clausulaBase: 2250000, subidas: 0, invertido: 0, blindadoHasta: Date.now() + 864e5, cesion: null, origen: "clausulazo" });
  b.set(d("juegoSaldos/Beto"), { saldo: increment(-1500000), op: "7" }, { merge: true });
  b.set(d("juegoSaldos/Ana"), { saldo: increment(1500000), op: "7" }, { merge: true });
  b.update(d("juegoEquipos/Ana"), { alineacion: { titulares: [], banquillo: [] }, op: "7" });
  b.set(...parte(d, 7, { tipo: "clausulazo", autor: "Beto", otro: "Ana", precio: 1500000, delta: { Beto: -1500000, Ana: 1500000 } }));
}));
await prueba("clausulazo pagándole menos al otro", "fallar", () => lote(B(), (b, d) => {
  b.set(d("juegoFichajes/7"), { id: 7, dueno: "Beto", compra: 1500000, fecha: 2, clausulaBase: 2250000, subidas: 0, invertido: 0, blindadoHasta: Date.now() + 864e5, cesion: null, origen: "clausulazo" });
  b.set(d("juegoSaldos/Beto"), { saldo: increment(-1500000), op: "7" }, { merge: true });
  b.set(d("juegoSaldos/Ana"), { saldo: increment(1), op: "7" }, { merge: true });
  b.set(...parte(d, 7, { tipo: "clausulazo", autor: "Beto", otro: "Ana", precio: 1500000, delta: { Beto: -1500000, Ana: 1500000 } }));
}));

await env.cleanup();
console.log(`\n${ok} bien, ${mal} mal`);
process.exit(mal ? 1 : 0);
