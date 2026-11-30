// Pruebas de seguridad de las reglas de Firestore en el emulador.
// Intentan ataques típicos (leer o cambiar ligas ajenas, darse dinero, suplantar a otro…)
// y comprueban que el juego normal sigue funcionando.
import { readFileSync } from "node:fs";
import { assertFails, assertSucceeds, initializeTestEnvironment } from "@firebase/rules-unit-testing";
import {
  arrayRemove, arrayUnion, collection, deleteDoc, doc, getDoc, getDocs, setDoc, updateDoc, writeBatch
} from "firebase/firestore";

const env = await initializeTestEnvironment({
  projectId: "demo-liguilla",
  firestore: { rules: readFileSync(new URL("../../firestore.rules", import.meta.url), "utf8"), host: "127.0.0.1", port: 8080 }
});

const L = "ABC234";
const sembrar = async () => {
  await env.clearFirestore();
  await env.withSecurityRulesDisabled(async ctx => {
    const db = ctx.firestore();
    await setDoc(doc(db, "ligas", L), {
      nombre: "Prueba", codigo: L, creador: "Ana", uids: ["ana", "ana2", "beto"],
      miembros: { Ana: { uids: ["ana", "ana2"], admin: true }, Beto: { uids: ["beto"], admin: false } }
    });
    await setDoc(doc(db, `ligas/${L}/juego/config`), { estado: "activa" });
    await setDoc(doc(db, `ligas/${L}/juego/mercado`), { items: [] });
    await setDoc(doc(db, `ligas/${L}/juegoEquipos/Ana`), { saldo: 50e6, plantilla: [1, 2], alineacion: { titulares: [1] } });
    await setDoc(doc(db, `ligas/${L}/juegoEquipos/Beto`), { saldo: 50e6, plantilla: [3], alineacion: { titulares: [3] } });
    await setDoc(doc(db, `ligas/${L}/juegoEventos/e1`), { tipo: "fichaje", ts: 1 });
    await setDoc(doc(db, `ligas/${L}/juegoMovs/m1`), { member: "Ana", cantidad: -5, ts: 1 });
    await setDoc(doc(db, `ligas/${L}/juegoPujas/Ana__7`), { member: "Ana", playerId: 7, cantidad: 1000000 });
    await setDoc(doc(db, `ligas/${L}/juegoJornadas/5`), { alineaciones: { Ana: { titulares: [1] }, Beto: { titulares: [3] } }, fijas: { Ana: { titulares: [1] }, Beto: { titulares: [3] } }, cerrada: false });
    await setDoc(doc(db, "pool/actual"), { jugadores: [] });
    await setDoc(doc(db, "usuarios/ana"), { ligas: [L] });
    await setDoc(doc(db, "jugadores/x"), { nombre: "x" });
  });
};

const como = uid => (uid ? env.authenticatedContext(uid) : env.unauthenticatedContext()).firestore();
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

console.log("\nAtaques que deben fallar");
const X = () => como("extrano"), B = () => como("beto"), A = () => como("ana");
await prueba("sin sesión no se lee nada", "fallar", () => getDoc(doc(como(null), "ligas", L)));
await prueba("un extraño no lee los equipos de una liga ajena", "fallar", () => getDoc(doc(X(), `ligas/${L}/juegoEquipos/Ana`)));
await prueba("un extraño no lee el mercado de una liga ajena", "fallar", () => getDoc(doc(X(), `ligas/${L}/juego/mercado`)));
await prueba("un extraño no se da dinero en una liga ajena", "fallar", () => updateDoc(doc(X(), `ligas/${L}/juegoEquipos/Ana`), { saldo: 999e6 }));
await prueba("un extraño no cambia las reglas de una liga ajena", "fallar", () => setDoc(doc(X(), `ligas/${L}/juego/config`), { estado: "espera" }, { merge: true }));
await prueba("nadie puede listar todas las ligas", "fallar", () => getDocs(collection(X(), "ligas")));
await prueba("nadie escribe los datos comunes (pool)", "fallar", () => setDoc(doc(A(), "pool/actual"), { jugadores: [] }));
await prueba("nadie escribe las notas de jornada", "fallar", () => setDoc(doc(A(), "notas/j1"), { x: 1 }));
await prueba("un móvil no lee las ligas de otro", "fallar", () => getDoc(doc(X(), "usuarios/ana")));
await prueba("al unirse no se puede meter a otra persona", "fallar", () => updateDoc(doc(X(), "ligas", L), {
  "miembros.Ceci": { uids: ["otro"] }, uids: arrayUnion("otro") }));
await prueba("al unirse no se pueden meter dos a la vez", "fallar", () => updateDoc(doc(X(), "ligas", L), {
  "miembros.Ceci": { uids: ["extrano"] }, uids: arrayUnion("extrano", "otro") }));
await prueba("al unirse no se puede borrar a otro miembro", "fallar", () => setDoc(doc(X(), "ligas", L), {
  codigo: L, uids: ["extrano"], miembros: { Ceci: { uids: ["extrano"] } } }));
await prueba("al unirse no se cambia el nombre de la liga", "fallar", () => updateDoc(doc(X(), "ligas", L), {
  nombre: "Hackeada", "miembros.Ceci": { uids: ["extrano"] }, uids: arrayUnion("extrano") }));
await prueba("crear una liga metiendo a otro móvil", "fallar", () => setDoc(doc(X(), "ligas", "ZZZ999"), {
  codigo: "ZZZ999", creador: "Yo", uids: ["extrano", "otro"], miembros: { Yo: { uids: ["extrano", "otro"] } } }));
await prueba("un rival no cambia la plantilla de otro", "fallar", () => updateDoc(doc(B(), `ligas/${L}/juegoEquipos/Ana`), { plantilla: [] }));
await prueba("un rival no crea el equipo de otro", "fallar", () => setDoc(doc(B(), `ligas/${L}/juegoEquipos/Ceci`), { saldo: 1 }));
await prueba("un rival no puja en nombre de otro", "fallar", () => setDoc(doc(B(), `ligas/${L}/juegoPujas/Ana__9`), { member: "Ana", playerId: 9, cantidad: 1 }));
await prueba("un rival no borra la puja de otro", "fallar", () => deleteDoc(doc(B(), `ligas/${L}/juegoPujas/Ana__7`)));
await prueba("una puja no puede ser negativa", "fallar", () => setDoc(doc(B(), `ligas/${L}/juegoPujas/Beto__9`), { member: "Beto", playerId: 9, cantidad: -5 }));
await prueba("no se borran eventos del tablón", "fallar", () => deleteDoc(doc(B(), `ligas/${L}/juegoEventos/e1`)));
await prueba("no se cambian movimientos de dinero", "fallar", () => updateDoc(doc(A(), `ligas/${L}/juegoMovs/m1`), { cantidad: 5e6 }));
await prueba("un extraño no crea invitaciones de una liga ajena", "fallar", () => setDoc(doc(X(), "invitaciones/abcdefghijklmnop1234"), { codigo: L, creada: 1 }));
await prueba("pedir ficha con datos raros", "fallar", () => setDoc(doc(X(), "fichasPedidas/123"), { ts: 1, hack: true }));
await prueba("un rival no cambia tu once con la jornada en marcha", "fallar", () => updateDoc(doc(B(), `ligas/${L}/juegoJornadas/5`), { "alineaciones.Ana": { titulares: [] }, ultimoCambio: "Beto" }));
await prueba("nadie toca la copia fijada de la jornada", "fallar", () => updateDoc(doc(A(), `ligas/${L}/juegoJornadas/5`), { "fijas.Ana": { titulares: [2] }, ultimoCambio: "Ana" }));
await prueba("nadie reabre o cierra una jornada", "fallar", () => updateDoc(doc(A(), `ligas/${L}/juegoJornadas/5`), { cerrada: true }));
await prueba("colecciones desconocidas cerradas", "fallar", () => setDoc(doc(A(), "cualquiera/x"), { a: 1 }));

console.log("\nJuego normal que debe funcionar");
await prueba("leer el pool de jugadores", "pasar", () => getDoc(doc(X(), "pool/actual")));
await prueba("crear una liga con su config", "pasar", () => {
  const db = X(), b = writeBatch(db);
  b.set(doc(db, "ligas", "QWE789"), { nombre: "Nueva", codigo: "QWE789", creador: "Yo", uids: ["extrano"], miembros: { Yo: { uids: ["extrano"], admin: true } } });
  b.set(doc(db, "ligas/QWE789/juego/config"), { estado: "espera" });
  return b.commit();
});
await prueba("ver una liga sabiendo el código", "pasar", () => getDoc(doc(X(), "ligas", L)));
await prueba("unirse a una liga", "pasar", () => updateDoc(doc(X(), "ligas", L), { "miembros.Ceci": { uids: ["extrano"], admin: false }, uids: arrayUnion("extrano") }));
await prueba("entrar desde otro móvil con tu nombre", "pasar", () => updateDoc(doc(X(), "ligas", L), { "miembros.Beto.uids": arrayUnion("extrano"), uids: arrayUnion("extrano") }));
await prueba("salir de la liga", "pasar", () => setDoc(doc(como("ana2"), "ligas", L), { miembros: { Ana: { uids: arrayRemove("ana2") } }, uids: arrayRemove("ana2") }, { merge: true }));
await prueba("ver tu equipo y el de los rivales", "pasar", () => getDoc(doc(B(), `ligas/${L}/juegoEquipos/Ana`)));
await prueba("cambiar tu alineación", "pasar", () => updateDoc(doc(como("ana2"), `ligas/${L}/juegoEquipos/Ana`), { alineacion: { titulares: [2] } }));
await prueba("cobrar/pagar a un rival en un traspaso", "pasar", () => updateDoc(doc(B(), `ligas/${L}/juegoEquipos/Ana`), { saldo: 60e6, alineacion: { titulares: [] } }));
await prueba("pujar y quitar tu puja", "pasar", async () => {
  await setDoc(doc(B(), `ligas/${L}/juegoPujas/Beto__9`), { member: "Beto", playerId: 9, cantidad: 2000000, ts: 1 });
  await deleteDoc(doc(B(), `ligas/${L}/juegoPujas/Beto__9`));
});
await prueba("apuntar un movimiento y un evento", "pasar", async () => {
  await setDoc(doc(B(), `ligas/${L}/juegoMovs/m2`), { member: "Beto", cantidad: -1, ts: 2 });
  await setDoc(doc(B(), `ligas/${L}/juegoEventos/e2`), { tipo: "x", ts: 2 });
});
await prueba("crear una invitación de tu liga y que otro la lea", "pasar", async () => {
  await setDoc(doc(B(), "invitaciones/abcdefghijklmnop1234"), { codigo: L, creada: 1 });
  await getDoc(doc(X(), "invitaciones/abcdefghijklmnop1234"));
});
await prueba("usar tu comodín en la jornada", "pasar", () => updateDoc(doc(A(), `ligas/${L}/juegoJornadas/5`), { "alineaciones.Ana": { titulares: [2] }, ultimoCambio: "Ana" }));
await prueba("guardar tus avisos del móvil", "pasar", () => setDoc(doc(X(), "usuarios/extrano"), { tokens: ["t"] }, { merge: true }));
await prueba("pedir la ficha de un jugador", "pasar", () => setDoc(doc(X(), "fichasPedidas/123"), { ts: 1 }));
await prueba("app de cláusulas sigue funcionando", "pasar", () => setDoc(doc(A(), "jugadores/x"), { nombre: "y" }));

await env.cleanup();
console.log(`\n${ok} bien, ${mal} mal`);
process.exit(mal ? 1 : 0);
