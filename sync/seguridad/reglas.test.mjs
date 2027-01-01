// Pruebas de seguridad de las reglas de Firestore en el emulador.
// Intentan ataques típicos (leer o cambiar ligas ajenas, darse dinero, suplantar a otro…)
// y comprueban que el juego normal sigue funcionando.
import {
  FieldPath, arrayRemove, arrayUnion, collection, deleteDoc, deleteField, doc, getDoc, getDocs, increment, query, serverTimestamp, setDoc, updateDoc, where, writeBatch
} from "firebase/firestore";
import { A, B, C, F7, L, P, X, como, env, fin, huella, lote, parte, prueba, pruebaPin, sembrar } from "./entorno.mjs";

// Foto de perfil mínima válida (data:image/jpeg;base64,…).
const FOTO = "data:image/jpeg;base64,/9j/4AAQSkZJRgABAQ==";

// ---- operaciones legítimas (las mismas cuentas que la app) ----
const subida = (db, precio = 200000, saldo = 50000000 - 200000) => lote(db, (b, d) => {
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
// Plazo de una cesión con un solo reloj: las reglas exigen hasta = desde + duración, al milisegundo.
const plazo = dura => { const desde = Date.now(); return { desde, hasta: desde + dura }; };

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
// Subir la cláusula quedando en negativo: vale hasta la deuda máxima que pone el árbitro (limite).
const conSaldo = (saldo, limite) => env.withSecurityRulesDisabled(ctx => setDoc(doc(ctx.firestore(), P("juegoSaldos/Ana")), { saldo, limite }));
await prueba("subir la cláusula quedando en negativo dentro de la deuda máxima", "pasar", async () => {
  await conSaldo(50000, 1000000);
  await subida(A(), 200000, 50000 - 200000);
});
await prueba("subir la cláusula pasándose de la deuda máxima", "fallar", async () => {
  await conSaldo(50000, 10000);
  await subida(A(), 200000, 50000 - 200000);
});
await prueba("cambiarse uno mismo la deuda máxima", "fallar", async () => {
  await conSaldo(50000, 10000);
  await lote(A(), (b, d) => {
    b.update(d("juegoFichajes/7"), { subidas: 1, invertido: 200000 });
    b.set(d("juegoSaldos/Ana"), { saldo: 50000 - 200000, op: "7", limite: 9000000 }, { merge: true });
    b.set(...parte(d, 7, { tipo: "subida", autor: "Ana", precio: 200000, delta: { Ana: -200000 } }));
  });
});
await prueba("subir la cláusula pagando menos", "fallar", () => subida(A(), 1000, 50000000 - 1000));
await prueba("subir la cláusula sin pagar", "fallar", () => lote(A(), (b, d) => {
  b.update(d("juegoFichajes/7"), { subidas: 1, invertido: 200000 });
  b.set(...parte(d, 7, { tipo: "subida", autor: "Ana", precio: 200000, delta: { Ana: -200000 } }));
}));
await prueba("subir la cláusula sin saldo (quedar en negativo)", "fallar", async () => {
  await env.withSecurityRulesDisabled(ctx => updateDoc(doc(ctx.firestore(), P("juegoSaldos/Ana")), { saldo: 1000 }));
  return subida(A(), 200000, 1000 - 200000);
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
await prueba("abandonar la liga", "pasar", () => setDoc(doc(A(), P("juegoBajas/Ana")), { ts: 1 }));
await prueba("hacer abandonar a otro", "fallar", () => setDoc(doc(B(), P("juegoBajas/Ana")), { ts: 1 }));
await prueba("abandonar con datos de más", "fallar", () => setDoc(doc(A(), P("juegoBajas/Ana")), { ts: 1, dinero: 5 }));
await prueba("borrar la liga siendo admin", "pasar", () => setDoc(doc(A(), P("juego/config")), { estado: "borrar", borrar: 1, borradaPor: "Ana" }, { merge: true }));
await prueba("borrar la liga sin ser admin", "fallar", () => setDoc(doc(B(), P("juego/config")), { estado: "borrar", borrar: 1, borradaPor: "Beto" }, { merge: true }));
await prueba("borrar la liga haciéndose pasar por el admin", "fallar", () => setDoc(doc(B(), P("juego/config")), { estado: "borrar", borrar: 1, borradaPor: "Ana" }, { merge: true }));
await prueba("cerrar la liga sin ser admin", "fallar", () => setDoc(doc(B(), P("juego/config")), { estado: "espera", cerrada: 1, cerradaPor: "Beto" }, { merge: true }));

console.log("\nOtras trampas");
await prueba("un rival no cambia tu once con la jornada en marcha", "fallar", () => updateDoc(doc(B(), P("juegoJornadas/5")), { "alineaciones.Ana": { titulares: [] }, ultimoCambio: "Beto" }));
await prueba("nadie toca la copia fijada de la jornada", "fallar", () => updateDoc(doc(A(), P("juegoJornadas/5")), { "fijas.Ana": { titulares: [2] }, ultimoCambio: "Ana" }));
await prueba("ver los favoritos de otro", "fallar", () => getDoc(doc(B(), P("juegoFavoritos/Ana"))));
await prueba("cambiar los favoritos de otro", "fallar", () => setDoc(doc(B(), P("juegoFavoritos/Ana")), { ids: ["7"] }));
await prueba("cambiar la foto de perfil de otro", "fallar", () => setDoc(doc(B(), P("juegoPerfiles/Ana")), { foto: FOTO, actualizado: 1 }));
await prueba("subir como foto algo que no es un JPEG", "fallar", () => setDoc(doc(A(), P("juegoPerfiles/Ana")), { foto: "<script>", actualizado: 1 }));
await prueba("un extraño no ve las fotos de una liga ajena", "fallar", () => getDoc(doc(X(), P("juegoPerfiles/Ana"))));
await prueba("votar en nombre de otro", "fallar", () => updateDoc(doc(B(), P("juegoPropuestas/p1")), { "votos.Ceci": true, ultimoVoto: "Beto" }));
await prueba("cambiar el voto de otro", "fallar", () => updateDoc(doc(B(), P("juegoPropuestas/p1")), { "votos.Ana": false, ultimoVoto: "Beto" }));
await prueba("un rival no puja en nombre de otro", "fallar", () => setDoc(doc(B(), P("juegoPujas/Ana__9")), { member: "Ana", playerId: 9, cantidad: 1 }));
await prueba("un rival no borra la puja de otro", "fallar", () => deleteDoc(doc(B(), P("juegoPujas/Ana__5"))));
await prueba("una puja no puede ser negativa", "fallar", () => setDoc(doc(B(), P("juegoPujas/Beto__5")), { member: "Beto", playerId: 5, cantidad: -5 }));
await prueba("el valor visto de una puja no puede ser texto", "fallar", () => setDoc(doc(B(), P("juegoPujas/Beto__5")), { member: "Beto", playerId: 5, cantidad: 2000000, valorVisto: "x" }));
await prueba("no se borran eventos del tablón", "fallar", () => deleteDoc(doc(B(), P("juegoEventos/e1"))));
await prueba("no se cambian movimientos de dinero", "fallar", () => updateDoc(doc(A(), P("juegoMovs/m1")), { cantidad: 5e6 }));
await prueba("un extraño no crea invitaciones de una liga ajena", "fallar", () => setDoc(doc(X(), "invitaciones/abcdefghijklmnop1234"), { codigo: L, creada: 1 }));
await prueba("pedir ficha con datos raros", "fallar", () => setDoc(doc(X(), "fichasPedidas/123"), { ts: 1, hack: true }));
await prueba("mandar avisos haciéndote pasar por otro", "fallar", () => setDoc(doc(B(), P("juegoEventos/e9")), { tipo: "aviso", autor: "Ana", titulo: "Hola", texto: "x", para: ["Ceci"], ts: 1 }));
await prueba("avisos larguísimos o con enlaces en la pestaña", "fallar", () => setDoc(doc(B(), P("juegoEventos/e9")), { tipo: "aviso", autor: "Beto", titulo: "x".repeat(200), texto: "x", tab: "https://malo", ts: 1 }));
await prueba("colecciones desconocidas cerradas", "fallar", () => setDoc(doc(A(), "cualquiera/x"), { a: 1 }));

console.log("\nJuego normal que debe funcionar");
await prueba("marcar tus favoritos", "pasar", () => setDoc(doc(A(), P("juegoFavoritos/Ana")), { ids: ["7", "9"] }));
await prueba("ver tus favoritos", "pasar", () => getDoc(doc(A(), P("juegoFavoritos/Ana"))));
await prueba("subir tu foto de perfil", "pasar", () => setDoc(doc(A(), P("juegoPerfiles/Ana")), { foto: FOTO, actualizado: 1 }));
await prueba("un rival ve tu foto", "pasar", () => getDoc(doc(B(), P("juegoPerfiles/Ana"))));
await prueba("quitar tu foto", "pasar", () => deleteDoc(doc(A(), P("juegoPerfiles/Ana"))));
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
  b.update(doc(X(), "ligas", L), { "miembros.Dani": { uids: ["extrano"], color: "#1f8ef0", admin: false, unido: Date.now(), pin: true }, uids: arrayUnion("extrano"), acceso: "Dani" });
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
const reinicia = pin => updateDoc(doc(A(), "ligas", L), { "miembros.Beto.uids": [], "miembros.Beto.pin": false, "miembros.Beto.reinicio": huella(L, "Beto", pin), uids: arrayRemove("beto"), acceso: "Beto", resetPor: "Ana" });
const reclama = (pin, borraReinicio = true) => {
  const b = writeBatch(X());
  b.update(doc(X(), "ligas", L), { "miembros.Beto.uids": ["extrano"], "miembros.Beto.pin": true, ...(borraReinicio ? { "miembros.Beto.reinicio": deleteField() } : {}), uids: arrayUnion("extrano"), acceso: "Beto" });
  b.set(doc(X(), P("claves/Beto")), { h: huella(L, "Beto", pin), creada: serverTimestamp() });
  return b.commit();
};
await prueba("el admin reinicia a quien olvidó el PIN y este vuelve con el PIN provisional", "pasar", async () => { await reinicia("PROV123456"); await reclama("PROV123456"); });
await prueba("tras un reinicio, quedarse la ficha sin el PIN provisional", "fallar", async () => { await reinicia("PROV123456"); await reclama("0000"); });
await prueba("tras un reinicio, quedarse la ficha dejando el reinicio puesto", "fallar", async () => { await reinicia("PROV123456"); await reclama("PROV123456", false); });
await prueba("reiniciar a otro sin dejar una huella válida", "fallar", () => updateDoc(doc(A(), "ligas", L), { "miembros.Beto.uids": [], "miembros.Beto.pin": false, "miembros.Beto.reinicio": "x", uids: arrayRemove("beto"), acceso: "Beto", resetPor: "Ana" }));
await prueba("ficha sin móvil ni reinicio: nadie se la queda", "fallar", async () => {
  await env.withSecurityRulesDisabled(ctx => updateDoc(doc(ctx.firestore(), "ligas", L), { "miembros.Beto.uids": [], "miembros.Beto.pin": false, uids: ["ana", "ana2", "ceci"] }));
  await reclama("1111", false);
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
await prueba("volver a elegir tras el fallo de la plantilla", "pasar", () => updateDoc(doc(A(), P("juegoEquipos/Ana")), { inicio: "aleatorio", pideAleatorio: true, reelegido: true }));
await prueba("quedarte desde cero tras el fallo", "pasar", () => updateDoc(doc(A(), P("juegoEquipos/Ana")), { reelegido: true }));
await prueba("volver a elegir dos veces", "fallar", async () => {
  await updateDoc(doc(A(), P("juegoEquipos/Ana")), { reelegido: true });
  return updateDoc(doc(A(), P("juegoEquipos/Ana")), { inicio: "aleatorio", pideAleatorio: true, reelegido: true });
});
await prueba("volver a elegir por otro", "fallar", () => updateDoc(doc(B(), P("juegoEquipos/Ana")), { inicio: "aleatorio", pideAleatorio: true, reelegido: true }));
await prueba("pasar a aleatorio sin la marca del arreglo", "fallar", () => updateDoc(doc(A(), P("juegoEquipos/Ana")), { inicio: "aleatorio", pideAleatorio: true }));
await prueba("ver tu equipo y el de los rivales", "pasar", () => getDoc(doc(B(), P("juegoEquipos/Ana"))));
await prueba("cambiar tu alineación", "pasar", () => updateDoc(doc(como("ana2"), P("juegoEquipos/Ana")), { alineacion: { titulares: [], banquillo: [7] } }));
const cierreOnce = ts => env.withSecurityRulesDisabled(ctx => setDoc(doc(ctx.firestore(), P("juego/arbitro")), { ultimaRevision: 1, cierreOnce: ts }));
await prueba("cambiar tu alineación antes del primer partido", "pasar", async () => {
  await cierreOnce(Date.now() + 36e5);
  await updateDoc(doc(A(), P("juegoEquipos/Ana")), { alineacion: { titulares: [], banquillo: [7] } });
});
await prueba("cambiar tu alineación con la jornada empezada (antes de que la fije el árbitro)", "fallar", async () => {
  await cierreOnce(Date.now() - 60e3);
  await updateDoc(doc(A(), P("juegoEquipos/Ana")), { alineacion: { titulares: [], banquillo: [7] } });
});
await prueba("sin jornada a la vista se cambia la alineación", "pasar", async () => {
  await cierreOnce(null);
  await updateDoc(doc(A(), P("juegoEquipos/Ana")), { alineacion: { titulares: [], banquillo: [7] } });
});
await prueba("subir la cláusula", "pasar", () => subida(A()));
await prueba("bajar la cláusula", "pasar", () => lote(B(), (b, d) => {
  b.update(d("juegoFichajes/9"), { subidas: 0, invertido: 0 });
  b.set(d("juegoSaldos/Beto"), { saldo: 50000000 + 200000, op: "9" }, { merge: true });
  b.set(...parte(d, 9, { tipo: "bajada", autor: "Beto", precio: 200000, delta: { Beto: 200000 } }));
}));
await prueba("vender a la máquina", "pasar", () => venta(A()));
await prueba("clausulazo", "pasar", () => clausulazo(B()));
// Aceptar una oferta la deja «acordada» y le retira ya el dinero al que ofreció; el traspaso lo hace el
// árbitro en el cierre del mercado. Echarse atrás se lo devuelve.
const acordar = (b, d, saldo = 47000000, precio = 3000000) => {
  b.update(d("juegoOfertas/o1"), { estado: "acordada", acordada: 2, reservada: true });
  b.set(d("juegoSaldos/Beto"), { saldo, op: "7" }, { merge: true });
  b.set(...parte(d, 7, { tipo: "reserva", autor: "Ana", otro: "Beto", precio, ref: "o1", delta: { Beto: -precio } }));
};
await prueba("aceptar una oferta retirando el dinero al que ofreció", "pasar", () => lote(A(), acordar));
await prueba("aceptar una oferta sin retirarle el dinero", "fallar", () => updateDoc(doc(A(), P("juegoOfertas/o1")), { estado: "acordada", acordada: 2, reservada: true }));
await prueba("aceptar una oferta retirándole menos", "fallar", () => lote(A(), (b, d) => acordar(b, d, 49000000, 1000000)));
await prueba("retirar una oferta ya aceptada", "fallar", async () => {
  await lote(A(), acordar);
  await updateDoc(doc(B(), P("juegoOfertas/o1")), { estado: "cancelada", resuelta: 3 });
});
await prueba("echarse atrás devolviendo el dinero", "pasar", async () => {
  await lote(A(), acordar);
  await lote(A(), (b, d) => {
    b.update(d("juegoOfertas/o1"), { estado: "pendiente", reservada: false });
    b.set(d("juegoSaldos/Beto"), { saldo: 50000000, op: "7" }, { merge: true });
    b.set(...parte(d, 7, { tipo: "devolucion", autor: "Ana", otro: "Beto", precio: 3000000, ref: "o1", delta: { Beto: 3000000 } }));
  });
});
await prueba("echarse atrás sin devolver el dinero", "fallar", async () => {
  await lote(A(), acordar);
  await updateDoc(doc(A(), P("juegoOfertas/o1")), { estado: "pendiente", reservada: false });
});
await prueba("completar uno mismo el traspaso de una oferta", "fallar", () => updateDoc(doc(A(), P("juegoOfertas/o1")), { estado: "aceptada", resuelta: 2 }));
await prueba("aceptar una cesión", "pasar", () => lote(B(), (b, d) => {
  b.update(d("juegoFichajes/7"), { cesion: { a: "Beto", ...plazo(7 * 864e5) } });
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
await prueba("cambiar de idea con la oferta de la liga: aceptar, rechazar y volver a aceptar", "pasar", async () => {
  await setDoc(doc(A(), P("juegoVentas/7")), { vendedor: "Ana", desde: 1 });
  for (const [estado, ts] of [["aceptada", 2], ["rechazada", 3], ["aceptada", 4]]) await updateDoc(doc(A(), P("juegoVentas/7")), { respuesta: { estado, ts } });
});
await prueba("responder a la oferta de la liga por un jugador de otro", "fallar", async () => {
  await setDoc(doc(A(), P("juegoVentas/7")), { vendedor: "Ana", desde: 1 });
  await updateDoc(doc(B(), P("juegoVentas/7")), { respuesta: { estado: "aceptada", ts: 2 } });
});
await prueba("pujar y quitar tu puja", "pasar", async () => {
  await setDoc(doc(B(), P("juegoPujas/Beto__5")), { member: "Beto", playerId: 5, cantidad: 2000000, valorVisto: 2000000, ts: Date.now() });
  await deleteDoc(doc(B(), P("juegoPujas/Beto__5")));
});
await prueba("pujar con una hora inventada (para ganar empates)", "fallar", () => setDoc(doc(B(), P("juegoPujas/Beto__5")), { member: "Beto", playerId: 5, cantidad: 2000000, ts: 1 }));
await prueba("pujar con campos de más", "fallar", () => setDoc(doc(B(), P("juegoPujas/Beto__5")), { member: "Beto", playerId: 5, cantidad: 2000000, ts: Date.now(), ganada: true }));
await prueba("ofertar con campos de más", "fallar", () => setDoc(doc(B(), P("juegoOfertas/o9")), { de: "Beto", a: "Ana", playerId: 7, cantidad: 1000000, estado: "pendiente", ts: Date.now(), reservada: true }));
await prueba("apuntar un movimiento suelto sin mover dinero", "fallar", () => setDoc(doc(B(), P("juegoMovs/m2")), { member: "Beto", cantidad: -1, concepto: "x", tipo: "x", ts: 2 }));
await prueba("apuntar un movimiento falso en el historial de otro", "fallar", () => setDoc(doc(B(), P("juegoMovs/m2")), { member: "Ana", cantidad: 50e6, concepto: "Premio", tipo: "premio", ts: 2 }));
await prueba("subir la cláusula apuntando su movimiento", "pasar", () => lote(A(), (b, d) => {
  b.update(d("juegoFichajes/7"), { subidas: 1, invertido: 200000 });
  b.set(d("juegoSaldos/Ana"), { saldo: 50000000 - 200000, op: "7" }, { merge: true });
  b.set(...parte(d, 7, { tipo: "subida", autor: "Ana", precio: 200000, delta: { Ana: -200000 } }));
  b.set(d("juegoMovs/m3"), { member: "Ana", cantidad: -200000, concepto: "Subida", tipo: "clausula", ts: 2 });
}));
await prueba("clausulazo apuntando el movimiento de los dos", "pasar", () => lote(B(), (b, d) => {
  b.set(d("juegoFichajes/7"), { id: 7, dueno: "Beto", compra: 1500000, fecha: 2, clausulaBase: 2250000, subidas: 0, invertido: 0, blindadoHasta: Date.now() + 864e5, cesion: null, origen: "clausulazo" });
  b.set(d("juegoSaldos/Beto"), { saldo: increment(-1500000), op: "7" }, { merge: true });
  b.set(d("juegoSaldos/Ana"), { saldo: increment(1500000), op: "7" }, { merge: true });
  b.update(d("juegoEquipos/Ana"), { alineacion: { titulares: [], banquillo: [] }, op: "7" });
  b.set(...parte(d, 7, { tipo: "clausulazo", autor: "Beto", otro: "Ana", precio: 1500000, delta: { Beto: -1500000, Ana: 1500000 } }));
  b.set(d("juegoMovs/m4"), { member: "Beto", cantidad: -1500000, concepto: "Clausulazo", tipo: "clausulazo", ts: 2 });
  b.set(d("juegoMovs/m5"), { member: "Ana", cantidad: 1500000, concepto: "Te clausulan", tipo: "clausulazo", ts: 2 });
}));
await prueba("apuntar un evento", "pasar", async () => {
  await setDoc(doc(B(), P("juegoEventos/e2")), { tipo: "oferta", publico: false, jugador: "7", autor: "Beto", titulo: "Oferta por tu jugador", texto: "Beto ofrece 3 M por X", para: ["Ana"], tab: "equipo", ts: Date.now(), avisado: false });
});
await prueba("votar y proponer", "pasar", async () => {
  await updateDoc(doc(B(), P("juegoPropuestas/p1")), { "votos.Beto": false, ultimoVoto: "Beto" });
  await setDoc(doc(C(), P("juegoPropuestas/p2")), { autor: "Ceci", titulo: "x", estado: "abierta", votos: { Ceci: true }, creada: Date.now(), plazo: Date.now() + 864e5 });
});
await prueba("proponer con un plazo inventado (años)", "fallar", () => setDoc(doc(C(), P("juegoPropuestas/p3")), { autor: "Ceci", titulo: "x", estado: "abierta", votos: { Ceci: true }, creada: 1, plazo: 4e12 }));
await prueba("proponer con campos de más", "fallar", () => setDoc(doc(C(), P("juegoPropuestas/p4")), { autor: "Ceci", titulo: "x", estado: "abierta", votos: { Ceci: true }, creada: 1, plazo: Date.now() + 864e5, aplicada: true }));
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
await prueba("usar tu comodín con el once ya cerrado", "pasar", async () => {
  await env.withSecurityRulesDisabled(ctx => setDoc(doc(ctx.firestore(), P("juego/arbitro")), { cierreOnce: Date.now() - 60e3 }));
  await comodin(A());
});
await prueba("cambiar tu once en directo sin gastar comodín", "fallar", () => updateDoc(doc(A(), P("juegoJornadas/5")), { "alineaciones.Ana": { titulares: [2] }, ultimoCambio: "Ana" }));
await prueba("usar más comodines de los que tiene la liga", "fallar", async () => {
  await env.withSecurityRulesDisabled(ctx => updateDoc(doc(ctx.firestore(), P("juegoEquipos/Ana")), { cambiosUsados: 1 }));
  await comodin(A());
});
await prueba("liga con 2 comodines: usar el segundo", "pasar", async () => {
  await env.withSecurityRulesDisabled(async ctx => {
    const db = ctx.firestore();   // una sola vez por contexto (el SDK 11.0.2 de la app no deja pedirla dos veces)
    await updateDoc(doc(db, P("juegoEquipos/Ana")), { cambiosUsados: 1 });
    await updateDoc(doc(db, P("juego/config")), { comodines: 2 });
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
console.log("\nApp de cláusulas (repo Mister)");
await prueba("app retirada: ni quien estaba vinculado cambia un jugador", "fallar", () => setDoc(doc(A(), "jugadores/x"), { nombre: "y" }));
await prueba("app retirada: nadie mete una operación", "fallar", () => setDoc(doc(A(), "operaciones/o1"), { estado: "pendiente" }));
await prueba("app retirada: nadie cambia el ratio", "fallar", () => setDoc(doc(A(), "liga/config"), { ratio: 2 }));
await prueba("app retirada: nadie se apunta solo a un miembro libre", "fallar", () => setDoc(doc(X(), "miembros/Beto"), { uid: "extrano", desde: 2 }));
await prueba("app retirada: nadie lee los tokens de avisos", "fallar", () => getDoc(doc(A(), "avisos/Ana")));
await prueba("un extraño finge que Mister ha caído", "fallar", () => setDoc(doc(X(), "mister/estado"), { ok: false }));
await prueba("todos leen la sesión de Mister", "pasar", () => getDoc(doc(X(), "mister/estado")));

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

// Contador de errores de los móviles.
const contar = (db, codigo = "unavailable", extra = {}) => setDoc(doc(db, P("juegoErrores/" + codigo)), { n: increment(1), ts: serverTimestamp(), v: "abc1234", ...extra }, { merge: true });
await prueba("contar un error de tu móvil", "pasar", () => contar(A()));
await prueba("contar dos veces el mismo error", "pasar", async () => { await contar(A()); await contar(B()); });
await prueba("contar errores de una liga ajena", "fallar", () => contar(X()));
await prueba("poner el contador a mano", "fallar", () => setDoc(doc(A(), P("juegoErrores/unavailable")), { n: 50, ts: serverTimestamp(), v: "abc1234" }));
await prueba("meter datos de más en el contador", "fallar", () => contar(A(), "unavailable", { quien: "Ana" }));
await prueba("código de error raro", "fallar", () => contar(A(), "Hola Ana"));
await prueba("leer los errores desde un móvil", "fallar", () => getDoc(doc(A(), P("juegoErrores/unavailable"))));

// ---- Auditoría: reglas que antes solo comprobaba el móvil ----
console.log("\nReglas de la auditoría");
const conArbitro = datos => env.withSecurityRulesDisabled(ctx => setDoc(doc(ctx.firestore(), P("juego/arbitro")), datos));
const ventana = (desde, hasta) => ({ cierreClausulas: { desde, hasta } });
const clausulazoBeto = (precio = 1500000) => lote(B(), (b, d) => {
  b.set(d("juegoFichajes/7"), { id: 7, dueno: "Beto", compra: precio, fecha: 2, clausulaBase: Math.round(Math.max(precio, 1000000) * 1.5), subidas: 0, invertido: 0, blindadoHasta: Date.now() + 864e5, cesion: null, origen: "clausulazo" });
  b.set(d("juegoSaldos/Beto"), { saldo: 50000000 - precio, op: "7" }, { merge: true });
  b.set(d("juegoSaldos/Ana"), { saldo: 50000000 + precio, op: "7" }, { merge: true });
  b.update(d("juegoEquipos/Ana"), { alineacion: { titulares: [], banquillo: [] }, op: "7" });
  b.set(...parte(d, 7, { tipo: "clausulazo", autor: "Beto", otro: "Ana", precio, delta: { Beto: -precio, Ana: precio } }));
});
await prueba("clausulazo dentro de las 24 h antes de la jornada", "fallar", async () => { await conArbitro(ventana(Date.now() - 1000, Date.now() + 36e5)); await clausulazoBeto(); });
await prueba("clausulazo con la ventana ya pasada o aún lejos", "pasar", async () => { await conArbitro(ventana(Date.now() + 36e5, Date.now() + 2 * 36e5)); await clausulazoBeto(); });
await prueba("clausulazo en la ventana si la liga lo permite (clausulasEnJornada)", "pasar", async () => {
  await conArbitro(ventana(Date.now() - 1000, Date.now() + 36e5));
  await env.withSecurityRulesDisabled(ctx => updateDoc(doc(ctx.firestore(), P("juego/config")), { clausulasEnJornada: true }));
  await clausulazoBeto();
});
const sinFijar = { ...ventana(Date.now() + 9 * 864e5, Date.now() + 10 * 864e5), cierreOnce: Date.now() - 60e3 };
await prueba("clausulazo con la jornada empezada y los onces sin fijar", "pasar", async () => { await conArbitro(sinFijar); await clausulazoBeto(); });
await prueba("clausulazo con los onces sin fijar, en una liga que los permite siempre", "pasar", async () => {
  await conArbitro(sinFijar);
  await env.withSecurityRulesDisabled(ctx => updateDoc(doc(ctx.firestore(), P("juego/config")), { clausulasEnJornada: true }));
  await clausulazoBeto();
});
await prueba("clausulazo con la jornada en juego y los onces ya fijados", "pasar", async () => { await conArbitro({ ...sinFijar, cierreOnce: Date.now() + 9 * 864e5 }); await clausulazoBeto(); });
await prueba("miembro número 13", "fallar", async () => {
  await env.withSecurityRulesDisabled(async ctx => {
    const m = {}; for (let i = 0; i < 12; i++) m["M" + i] = { uids: ["u" + i], admin: i === 0, pin: true };
    await updateDoc(doc(ctx.firestore(), "ligas", L), { miembros: m, uids: Object.keys(m).map((_, i) => "u" + i), admins: ["M0"] });
  });
  const b = writeBatch(X());
  b.update(doc(X(), "ligas", L), { "miembros.Dani": { uids: ["extrano"], admin: false, pin: true }, uids: arrayUnion("extrano"), acceso: "Dani" });
  b.set(doc(X(), P("claves/Dani")), { h: huella(L, "Dani", "555555"), creada: serverTimestamp() });
  await b.commit();
});
await prueba("movimiento inventado junto a una operación legítima", "fallar", () => lote(A(), (b, d) => {
  b.update(d("juegoFichajes/7"), { subidas: 1, invertido: 200000 });
  b.set(d("juegoSaldos/Ana"), { saldo: 50000000 - 200000, op: "7" }, { merge: true });
  b.set(...parte(d, 7, { tipo: "subida", autor: "Ana", precio: 200000, delta: { Ana: -200000 } }));
  b.set(doc(A(), P("juegoMovs/falso")), { member: "Ana", cantidad: 99000000, concepto: "Premio inventado", tipo: "premio", ts: Date.now() });
}));
await prueba("movimiento con la cantidad del parte pero un tipo inventado", "fallar", () => lote(A(), (b, d) => {
  b.update(d("juegoFichajes/7"), { subidas: 1, invertido: 200000 });
  b.set(d("juegoSaldos/Ana"), { saldo: 50000000 - 200000, op: "7" }, { merge: true });
  b.set(...parte(d, 7, { tipo: "subida", autor: "Ana", precio: 200000, delta: { Ana: -200000 } }));
  b.set(doc(A(), P("juegoMovs/falso2")), { member: "Ana", cantidad: -200000, concepto: "x", tipo: "premio", ts: Date.now() });
}));
await prueba("puja con un valor visto inventado muy bajo", "fallar", () => setDoc(doc(B(), P("juegoPujas/Beto__7")), { member: "Beto", playerId: 7, cantidad: 900000, valorVisto: 500000, ts: Date.now() }));
await prueba("puja con el valor visto real", "pasar", () => setDoc(doc(B(), P("juegoPujas/Beto__7")), { member: "Beto", playerId: 7, cantidad: 1000000, valorVisto: 1000000, ts: Date.now() }));
await prueba("puja con un valor visto algo más alto (el valor bajó)", "pasar", () => setDoc(doc(B(), P("juegoPujas/Beto__7")), { member: "Beto", playerId: 7, cantidad: 1100000, valorVisto: 1100000, ts: Date.now() }));

console.log("\nAuditoría de ciberseguridad: críticos corregidos (V1, V2)");
// Dos jugadores de Beto a 2 M con cláusula base 3 M (150 %): para los ataques de solape de partes.
const dosDeBeto = () => env.withSecurityRulesDisabled(async ctx => {
  const db = ctx.firestore();
  await setDoc(doc(db, P("juegoFichajes/8")), { id: 8, dueno: "Beto", compra: 2000000, fecha: 1, clausulaBase: 3000000, subidas: 0, invertido: 0, blindadoHasta: 0, cesion: null });
  await setDoc(doc(db, P("juegoFichajes/9")), { id: 9, dueno: "Beto", compra: 2000000, fecha: 1, clausulaBase: 3000000, subidas: 0, invertido: 0, blindadoHasta: 0, cesion: null });
  await updateDoc(doc(db, P("juego/valores")), { valor: { "7": 1000000, "8": 2000000, "9": 2000000 } });
});
// V1a: aceptar una oferta (reserva) y, de paso, reescribir la cláusula de la ficha.
await prueba("V1a aceptar una oferta reescribiendo la ficha (cláusula gigante)", "fallar", () => lote(A(), (b, d) => {
  b.update(d("juegoOfertas/o1"), { estado: "acordada", acordada: 2, reservada: true });
  b.set(d("juegoSaldos/Beto"), { saldo: 50000000 - 3000000, op: "7" }, { merge: true });
  b.set(...parte(d, 7, { tipo: "reserva", autor: "Ana", otro: "Beto", precio: 3000000, ref: "o1", delta: { Beto: -3000000 } }));
  b.update(d("juegoFichajes/7"), { clausulaBase: 3000000000000 });
}));
// V1b: con una devolución, recuperar un jugador que ya es de un tercero.
await prueba("V1b devolución que cambia el dueño de una ficha ajena", "fallar", async () => {
  await env.withSecurityRulesDisabled(async ctx => {
    const db = ctx.firestore();
    await updateDoc(doc(db, P("juegoOfertas/o1")), { estado: "acordada", reservada: true });
    await updateDoc(doc(db, P("juegoFichajes/7")), { dueno: "Ceci" });
  });
  return lote(A(), (b, d) => {
    b.update(d("juegoOfertas/o1"), { estado: "rechazada", reservada: false });
    b.set(d("juegoSaldos/Beto"), { saldo: 50000000 + 3000000, op: "7" }, { merge: true });
    b.set(...parte(d, 7, { tipo: "devolucion", autor: "Ana", otro: "Beto", precio: 3000000, ref: "o1", delta: { Beto: 3000000 } }));
    b.update(d("juegoFichajes/7"), { dueno: "Ana" });
  });
});
// V1c: aceptar una oferta y regalar la ficha a un tercero.
await prueba("V1c aceptar una oferta y regalar la ficha a otro", "fallar", () => lote(A(), (b, d) => {
  b.update(d("juegoOfertas/o1"), { estado: "acordada", acordada: 2, reservada: true });
  b.set(d("juegoSaldos/Beto"), { saldo: 50000000 - 3000000, op: "7" }, { merge: true });
  b.set(...parte(d, 7, { tipo: "reserva", autor: "Ana", otro: "Beto", precio: 3000000, ref: "o1", delta: { Beto: -3000000 } }));
  b.update(d("juegoFichajes/7"), { dueno: "Ceci" });
}));
// V2a: dos clausulazos al mismo precio con un único descuento de saldo (saldo apunta a un solo parte).
await prueba("V2a dos clausulazos pagando uno", "fallar", async () => {
  await dosDeBeto();
  return lote(A(), (b, d) => {
    for (const id of [8, 9]) {
      b.set(d("juegoFichajes/" + id), { id, dueno: "Ana", compra: 3000000, fecha: 2, clausulaBase: 4500000, subidas: 0, invertido: 0, blindadoHasta: 0, cesion: null });
      b.set(...parte(d, id, { tipo: "clausulazo", autor: "Ana", otro: "Beto", precio: 3000000, delta: { Ana: -3000000, Beto: 3000000 } }));
    }
    b.set(d("juegoSaldos/Ana"), { saldo: 50000000 - 3000000, op: "8" }, { merge: true });
    b.set(d("juegoSaldos/Beto"), { saldo: 50000000 + 3000000, op: "8" }, { merge: true });
  });
});
// V2b: dos subidas de cláusula con un único descuento.
await prueba("V2b dos subidas de cláusula pagando una", "fallar", async () => {
  await dosDeBeto();
  return lote(B(), (b, d) => {
    for (const id of [8, 9]) { b.update(d("juegoFichajes/" + id), { subidas: 1, invertido: 400000 }); b.set(...parte(d, id, { tipo: "subida", autor: "Beto", precio: 400000, delta: { Beto: -400000 } })); }
    b.set(d("juegoSaldos/Beto"), { saldo: 50000000 - 400000, op: "8" }, { merge: true });
  });
});

console.log("\nJuego normal que debe seguir funcionando (reserva, devolución, cesión)");
// Aceptar una oferta de verdad: se reserva el dinero del que ofreció y la ficha no cambia.
await prueba("aceptar una oferta (reserva), la ficha intacta", "pasar", () => lote(A(), (b, d) => {
  b.update(d("juegoOfertas/o1"), { estado: "acordada", acordada: 2, reservada: true });
  b.set(d("juegoSaldos/Beto"), { saldo: 50000000 - 3000000, op: "7" }, { merge: true });
  b.set(...parte(d, 7, { tipo: "reserva", autor: "Ana", otro: "Beto", precio: 3000000, ref: "o1", delta: { Beto: -3000000 } }));
}));
// Echarse atrás de una oferta aceptada: se le devuelve el dinero al que ofreció.
await prueba("echarse atrás de una oferta (devolución)", "pasar", async () => {
  await env.withSecurityRulesDisabled(ctx => updateDoc(doc(ctx.firestore(), P("juegoOfertas/o1")), { estado: "acordada", reservada: true }));
  return lote(A(), (b, d) => {
    b.update(d("juegoOfertas/o1"), { estado: "pendiente", reservada: false });
    b.set(d("juegoSaldos/Beto"), { saldo: 50000000 + 3000000, op: "7" }, { merge: true });
    b.set(...parte(d, 7, { tipo: "devolucion", autor: "Ana", otro: "Beto", precio: 3000000, ref: "o1", delta: { Beto: 3000000 } }));
  });
});
// Aceptar una cesión: el que la recibe (Beto) paga el precio pactado al dueño (Ana).
await prueba("aceptar una cesión", "pasar", () => lote(B(), (b, d) => {
  b.update(d("juegoCesiones/c1"), { estado: "aceptada", resuelta: 2 });
  b.update(d("juegoFichajes/7"), { cesion: { a: "Beto", ...plazo(7 * 864e5) } });
  b.set(d("juegoSaldos/Beto"), { saldo: 50000000 - 500000, op: "7" }, { merge: true });
  b.set(d("juegoSaldos/Ana"), { saldo: 50000000 + 500000, op: "7" }, { merge: true });
  b.set(...parte(d, 7, { tipo: "cesion", autor: "Beto", otro: "Ana", precio: 500000, ref: "c1", delta: { Beto: -500000, Ana: 500000 } }));
}));

console.log("\nAuditoría de ciberseguridad: fallos altos (V3, V4, V7, V7b)");
// V7: unirse con un color que no es un hex (un valor CSS tipo url() delataría a quien lo mire).
await prueba("V7 unirse con un color CSS malicioso", "fallar", () => {
  const b = writeBatch(X());
  b.update(doc(X(), "ligas", L), { "miembros.Eva": { uids: ["extrano"], color: "url(https://x/y)", admin: false, unido: Date.now(), pin: true }, uids: arrayUnion("extrano"), acceso: "Eva" });
  b.set(doc(X(), P("claves/Eva")), { h: huella(L, "Eva", "555555"), creada: serverTimestamp() });
  return b.commit();
});
// V7b: unirse con unido=0 para colarse como el miembro más antiguo y heredar el admin.
await prueba("V7b unirse con unido=0", "fallar", () => {
  const b = writeBatch(X());
  b.update(doc(X(), "ligas", L), { "miembros.Eva": { uids: ["extrano"], color: "#1f8ef0", admin: false, unido: 0, pin: true }, uids: arrayUnion("extrano"), acceso: "Eva" });
  b.set(doc(X(), P("claves/Eva")), { h: huella(L, "Eva", "555555"), creada: serverTimestamp() });
  return b.commit();
});
// V3: la cesión no puede durar más de los días pactados (c1 son 7 días).
await prueba("V3 cesión eterna (hasta lejísimos)", "fallar", () => lote(B(), (b, d) => {
  b.update(d("juegoCesiones/c1"), { estado: "aceptada", resuelta: 2 });
  b.update(d("juegoFichajes/7"), { cesion: { a: "Beto", ...plazo(9999 * 864e5) } });
  b.set(d("juegoSaldos/Beto"), { saldo: 50000000 - 500000, op: "7" }, { merge: true });
  b.set(d("juegoSaldos/Ana"), { saldo: 50000000 + 500000, op: "7" }, { merge: true });
  b.set(...parte(d, 7, { tipo: "cesion", autor: "Beto", otro: "Ana", precio: 500000, ref: "c1", delta: { Beto: -500000, Ana: 500000 } }));
}));
// V4: al traspasar un jugador no se puede vaciar la alineación del rival (solo sale el traspasado).
const ceder7ConAlineacion = (titDespues) => lote(B(), (b, d) => {
  b.update(d("juegoCesiones/c1"), { estado: "aceptada", resuelta: 2 });
  b.update(d("juegoFichajes/7"), { cesion: { a: "Beto", ...plazo(7 * 864e5) } });
  b.set(d("juegoSaldos/Beto"), { saldo: 50000000 - 500000, op: "7" }, { merge: true });
  b.set(d("juegoSaldos/Ana"), { saldo: 50000000 + 500000, op: "7" }, { merge: true });
  b.update(d("juegoEquipos/Ana"), { alineacion: { titulares: titDespues, banquillo: [] }, op: "7" });
  b.set(...parte(d, 7, { tipo: "cesion", autor: "Beto", otro: "Ana", precio: 500000, ref: "c1", delta: { Beto: -500000, Ana: 500000 } }));
});
const ponerAlineacionAna = () => env.withSecurityRulesDisabled(ctx => updateDoc(doc(ctx.firestore(), P("juegoEquipos/Ana")), { alineacion: { titulares: [7, 99], banquillo: [] } }));
await prueba("V4 vaciar la alineación del rival al traspasar", "fallar", async () => { await ponerAlineacionAna(); return ceder7ConAlineacion([]); });
await prueba("V4 traspaso que quita solo al jugador traspasado", "pasar", async () => { await ponerAlineacionAna(); return ceder7ConAlineacion([99]); });

console.log("\nGastar en negativo hasta la deuda máxima (clausulazo, cesión y ofertas)");
// El que paga parte de un saldo y una deuda máxima (limite, la que calcula el árbitro como la puja máxima).
const conSaldoDe = (nombre, saldo, limite) => env.withSecurityRulesDisabled(ctx => setDoc(doc(ctx.firestore(), P("juegoSaldos/" + nombre)), limite === undefined ? { saldo } : { saldo, limite }));
const clausulazoDesde = (saldoAntes, precio = 1500000) => lote(B(), (b, d) => {
  b.set(d("juegoFichajes/7"), { id: 7, dueno: "Beto", compra: precio, fecha: 2, clausulaBase: Math.round(Math.max(precio, 1000000) * 1.5), subidas: 0, invertido: 0, blindadoHasta: Date.now() + 864e5, cesion: null, origen: "clausulazo" });
  b.set(d("juegoSaldos/Beto"), { saldo: saldoAntes - precio, op: "7" }, { merge: true });
  b.set(d("juegoSaldos/Ana"), { saldo: 50000000 + precio, op: "7" }, { merge: true });
  b.update(d("juegoEquipos/Ana"), { alineacion: { titulares: [], banquillo: [] }, op: "7" });
  b.set(...parte(d, 7, { tipo: "clausulazo", autor: "Beto", otro: "Ana", precio, delta: { Beto: -precio, Ana: precio } }));
});
await prueba("clausulazo sin saldo, dentro de la deuda máxima", "pasar", async () => { await conSaldoDe("Beto", 100000, 2000000); await clausulazoDesde(100000); });
await prueba("clausulazo justo hasta la deuda máxima", "pasar", async () => { await conSaldoDe("Beto", 100000, 1400000); await clausulazoDesde(100000); });
await prueba("clausulazo pasándose un euro de la deuda máxima", "fallar", async () => { await conSaldoDe("Beto", 100000, 1399999); await clausulazoDesde(100000); });
await prueba("clausulazo en negativo sin deuda máxima del árbitro", "fallar", async () => { await conSaldoDe("Beto", 100000); await clausulazoDesde(100000); });
await prueba("clausulazo con saldo de sobra sigue funcionando", "pasar", () => clausulazoDesde(50000000));
await prueba("dos clausulazos en negativo pagando uno", "fallar", async () => {
  await dosDeBeto();
  await conSaldoDe("Ana", 0, 9000000);
  return lote(A(), (b, d) => {
    for (const id of [8, 9]) {
      b.set(d("juegoFichajes/" + id), { id, dueno: "Ana", compra: 3000000, fecha: 2, clausulaBase: 4500000, subidas: 0, invertido: 0, blindadoHasta: 0, cesion: null });
      b.set(...parte(d, id, { tipo: "clausulazo", autor: "Ana", otro: "Beto", precio: 3000000, delta: { Ana: -3000000, Beto: 3000000 } }));
    }
    b.set(d("juegoSaldos/Ana"), { saldo: -3000000, op: "8" }, { merge: true });
    b.set(d("juegoSaldos/Beto"), { saldo: 50000000 + 3000000, op: "8" }, { merge: true });
  });
});
const aceptarCesionDesde = saldoAntes => lote(B(), (b, d) => {
  b.update(d("juegoCesiones/c1"), { estado: "aceptada", resuelta: 2 });
  b.update(d("juegoFichajes/7"), { cesion: { a: "Beto", ...plazo(7 * 864e5) } });
  b.set(d("juegoSaldos/Beto"), { saldo: saldoAntes - 500000, op: "7" }, { merge: true });
  b.set(d("juegoSaldos/Ana"), { saldo: 50000000 + 500000, op: "7" }, { merge: true });
  b.set(...parte(d, 7, { tipo: "cesion", autor: "Beto", otro: "Ana", precio: 500000, ref: "c1", delta: { Beto: -500000, Ana: 500000 } }));
});
await prueba("aceptar una cesión en negativo dentro de la deuda máxima", "pasar", async () => { await conSaldoDe("Beto", 100000, 400000); await aceptarCesionDesde(100000); });
await prueba("aceptar una cesión pasándose de la deuda máxima", "fallar", async () => { await conSaldoDe("Beto", 100000, 399999); await aceptarCesionDesde(100000); });
const reservarDesde = saldoAntes => lote(A(), (b, d) => {
  b.update(d("juegoOfertas/o1"), { estado: "acordada", acordada: 2, reservada: true });
  b.set(d("juegoSaldos/Beto"), { saldo: saldoAntes - 3000000, op: "7" }, { merge: true });
  b.set(...parte(d, 7, { tipo: "reserva", autor: "Ana", otro: "Beto", precio: 3000000, ref: "o1", delta: { Beto: -3000000 } }));
});
await prueba("reservar el dinero de una oferta en negativo dentro de la deuda máxima", "pasar", async () => { await conSaldoDe("Beto", 1000000, 2000000); await reservarDesde(1000000); });
await prueba("reservar el dinero de una oferta pasándose de la deuda máxima", "fallar", async () => { await conSaldoDe("Beto", 1000000, 1999999); await reservarDesde(1000000); });

console.log("\nAuditoría 2: máximo de plantilla (el árbitro publica 'plazas' en juegoSaldos)");
// 'plazas' lo pone el árbitro; aquí lo sembramos para simular una plantilla llena (maxPlantilla por defecto 24).
const plazasDe = (n, plazas) => env.withSecurityRulesDisabled(ctx => updateDoc(doc(ctx.firestore(), P("juegoSaldos/" + n)), { plazas }));
// Clausulazo (lo compra Beto, o.autor): con la plantilla llena no entra; con una plaza libre, sí.
await prueba("plantilla llena: no se puede clausulazo", "fallar", async () => { await plazasDe("Beto", 24); return clausulazo(B()); });
await prueba("con una plaza libre, el clausulazo entra", "pasar", async () => { await plazasDe("Beto", 23); return clausulazo(B()); });
// Reserva de una oferta (la compra Beto, o.otro): con la plantilla llena no se puede aceptar.
await prueba("plantilla llena: no se puede reservar una oferta", "fallar", async () => {
  await plazasDe("Beto", 24);
  return lote(A(), (b, d) => {
    b.update(d("juegoOfertas/o1"), { estado: "acordada", acordada: 2, reservada: true });
    b.set(d("juegoSaldos/Beto"), { saldo: 50000000 - 3000000, op: "7" }, { merge: true });
    b.set(...parte(d, 7, { tipo: "reserva", autor: "Ana", otro: "Beto", precio: 3000000, ref: "o1", delta: { Beto: -3000000 } }));
  });
});
// El contador de plazas solo lo pone el árbitro: desde el móvil no se puede bajar para hacerse sitio.
await prueba("no se puede bajar tu propio contador de plazas", "fallar", async () => {
  await plazasDe("Beto", 23);
  return lote(B(), (b, d) => {
    b.set(d("juegoFichajes/7"), { id: 7, dueno: "Beto", compra: 1500000, fecha: 2, clausulaBase: 2250000, subidas: 0, invertido: 0, blindadoHasta: Date.now() + 864e5, cesion: null, origen: "clausulazo" });
    b.set(d("juegoSaldos/Beto"), { saldo: 48500000, op: "7", plazas: 0 }, { merge: true });
    b.set(d("juegoSaldos/Ana"), { saldo: 51500000, op: "7" }, { merge: true });
    b.update(d("juegoEquipos/Ana"), { alineacion: { titulares: [], banquillo: [] }, op: "7" });
    b.set(...parte(d, 7, { tipo: "clausulazo", autor: "Beto", otro: "Ana", precio: 1500000, delta: { Beto: -1500000, Ana: 1500000 } }));
  });
});

console.log("\nAuditoría 2: deshacer una venta aceptada cuyo dinero ya gastaste");
// Ana aceptó una oferta de Beto por su jugador (o1 acordada): ese dinero cuenta ya para su deuda máxima (limite).
// Deshacerla (devolución) solo vale si, sin ese dinero, no se pasa de su deuda máxima.
const deshacerVenta = () => lote(A(), (b, d) => {
  b.update(d("juegoOfertas/o1"), { estado: "pendiente", reservada: false });
  b.set(d("juegoSaldos/Beto"), { saldo: 53000000, op: "7" }, { merge: true });
  b.set(...parte(d, 7, { tipo: "devolucion", autor: "Ana", otro: "Beto", precio: 3000000, ref: "o1", delta: { Beto: 3000000 } }));
});
const prepararDeshacer = (saldoAna, limiteAna) => env.withSecurityRulesDisabled(ctx => {
  const db = ctx.firestore();
  return Promise.all([
    setDoc(doc(db, P("juegoFichajes/7")), { id: 7, dueno: "Ana", compra: 1000000, fecha: 1, clausulaBase: 1500000, subidas: 0, invertido: 0, blindadoHasta: 0, cesion: null }),
    setDoc(doc(db, P("juegoOfertas/o1")), { de: "Beto", a: "Ana", playerId: 7, cantidad: 3000000, estado: "acordada", reservada: true }),
    setDoc(doc(db, P("juegoSaldos/Beto")), { saldo: 50000000 }),
    setDoc(doc(db, P("juegoSaldos/Ana")), { saldo: saldoAna, limite: limiteAna }),
  ]);
});
// Ya gastó el dinero (saldo -3M con deuda máxima 3M, toda de esta venta): sin ella se pasaría, no puede deshacerla.
await prueba("deshacer una venta aceptada cuyo dinero ya gastaste", "fallar", async () => { await prepararDeshacer(-3000000, 3000000); return deshacerVenta(); });
// No la ha gastado (saldo 0): sin ese dinero sigue cuadrando, así que sí puede deshacerla.
await prueba("deshacer una venta aceptada que no has gastado", "pasar", async () => { await prepararDeshacer(0, 3000000); return deshacerVenta(); });

console.log("\nTraspasos de un jugador alineado, con los id como texto (así los guarda la app)");
const alinear = (titulares, banquillo = []) => env.withSecurityRulesDisabled(ctx => setDoc(doc(ctx.firestore(), P("juegoEquipos/Ana")), { inicio: "vacio", cambiosUsados: 0, alineacion: { titulares, banquillo } }));
await prueba("clausulazo a un titular con id de texto", "pasar", async () => { await sembrar(); await alinear(["7"]); return clausulazo(B()); });
await prueba("clausulazo a un suplente con id de texto", "pasar", async () => { await sembrar(); await alinear([], ["7"]); return clausulazo(B()); });
await prueba("clausulazo sacando además a otro del once", "fallar", async () => { await sembrar(); await alinear(["7", "8"]); return clausulazo(B()); });

console.log("\nRetirar una cesión, con el id del jugador como texto");
const cesionTexto = () => env.withSecurityRulesDisabled(ctx => setDoc(doc(ctx.firestore(), P("juegoCesiones/c2")), { de: "Ana", a: "Beto", playerId: "7", dias: 7, precio: 0, estado: "pendiente", ts: 1 }));
const retirar = db => updateDoc(doc(db, P("juegoCesiones/c2")), { estado: "cancelada", resuelta: Date.now() });
await prueba("retirar tu cesión sin contestar", "pasar", async () => { await sembrar(); await cesionTexto(); return retirar(A()); });
await prueba("retirar la cesión de otro", "fallar", async () => { await sembrar(); await cesionTexto(); return retirar(B()); });


console.log("\nOnce preparado para la jornada siguiente (solo de su dueño)");
const borrador = () => ({ alineacion: { formacion: "4-4-2", titulares: ["7"], banquillo: [], capitan: null } });
const conBorrador = async () => { await sembrar(); await env.withSecurityRulesDisabled(ctx => setDoc(doc(ctx.firestore(), P("juegoBorradores/Ana")), borrador())); };
const cierre = ms => env.withSecurityRulesDisabled(ctx => setDoc(doc(ctx.firestore(), P("juego/arbitro")), { cierreOnce: Date.now() + ms }));
await prueba("guardar tu once preparado", "pasar", async () => { await sembrar(); return setDoc(doc(A(), P("juegoBorradores/Ana")), borrador()); });
await prueba("cambiar tu once preparado", "pasar", async () => { await conBorrador(); return setDoc(doc(A(), P("juegoBorradores/Ana")), borrador()); });
await prueba("leer tu once preparado", "pasar", async () => { await conBorrador(); return getDoc(doc(A(), P("juegoBorradores/Ana"))); });
await prueba("un rival no lee tu once preparado", "fallar", async () => { await conBorrador(); return getDoc(doc(B(), P("juegoBorradores/Ana"))); });
await prueba("un rival no lista los onces preparados", "fallar", async () => { await conBorrador(); return getDocs(collection(B(), P("juegoBorradores"))); });
await prueba("un rival no cambia tu once preparado", "fallar", async () => { await conBorrador(); return setDoc(doc(B(), P("juegoBorradores/Ana")), borrador()); });
await prueba("con la jornada ya empezada no se toca el preparado", "fallar", async () => { await conBorrador(); await cierre(-1000); return setDoc(doc(A(), P("juegoBorradores/Ana")), borrador()); });
await prueba("el preparado no admite otros campos", "fallar", async () => { await sembrar(); return setDoc(doc(A(), P("juegoBorradores/Ana")), { ...borrador(), total: 99 }); });

console.log("\nFicha y once bien formados al traspasar");
// Once completo de Ana, como lo guarda la app: el 7 es titular y capitán.
const ONCE = { formacion: "4-3-3", titulares: ["5", "7", "8"], banquillo: ["3", "4"], capitan: "7" };
const conOnce = (al = ONCE) => env.withSecurityRulesDisabled(ctx => setDoc(doc(ctx.firestore(), P("juegoEquipos/Ana")), { inicio: "vacio", cambiosUsados: 0, alineacion: al }));
// Clausulazo de Beto por el 7 de Ana, con la ficha y el once que se pidan.
const clausulazoCon = (ficha, al) => lote(B(), (b, d) => {
  b.set(d("juegoFichajes/7"), { id: "7", dueno: "Beto", compra: 1500000, fecha: 2, clausulaBase: 2250000, subidas: 0, invertido: 0, blindadoHasta: Date.now() + 864e5, cesion: null, origen: "clausulazo", anterior: "Ana", ...ficha });
  b.set(d("juegoSaldos/Beto"), { saldo: 48500000, op: "7" }, { merge: true });
  b.set(d("juegoSaldos/Ana"), { saldo: 51500000, op: "7" }, { merge: true });
  b.update(d("juegoEquipos/Ana"), { alineacion: al, op: "7" });
  b.set(...parte(d, 7, { tipo: "clausulazo", autor: "Beto", otro: "Ana", precio: 1500000, delta: { Beto: -1500000, Ana: 1500000 } }));
});
const SIN7 = { ...ONCE, titulares: ["5", "8"], capitan: null };
const caso = (nombre, debe, ficha, al) => prueba(nombre, debe, async () => { await conOnce(); return clausulazoCon(ficha, al); });
await caso("clausulazo al capitán: sale él y el resto sigue igual", "pasar", {}, SIN7);
await caso("clausulazo con los onces sin fijar (alInicio)", "pasar", { alInicio: { de: "Ana", puesto: "titulares", capitan: true } }, SIN7);
await caso("clausulazo con la ficha de otro jugador", "fallar", { id: "9" }, SIN7);
await caso("clausulazo con campos de más en la ficha", "fallar", { regalo: 1 }, SIN7);
await caso("clausulazo cambiando la formación del rival", "fallar", {}, { ...SIN7, formacion: "5-4-1" });
await caso("clausulazo poniéndole otro capitán al rival", "fallar", {}, { ...SIN7, capitan: "8" });
await caso("clausulazo cambiando el orden del banquillo del rival", "fallar", {}, { ...SIN7, banquillo: ["4", "3"] });
await caso("clausulazo repitiendo un titular del rival", "fallar", {}, { ...SIN7, titulares: ["5", "8", "8"] });
await prueba("quitarle el capitán a otro al clausular a un suplente", "fallar", async () => {
  await conOnce({ ...ONCE, titulares: ["5", "8"], banquillo: ["7"], capitan: "8" });
  return clausulazoCon({}, { ...ONCE, titulares: ["5", "8"], banquillo: [], capitan: null });
});
const aceptarOfertaCon = al => lote(A(), (b, d) => {
  b.update(d("juegoOfertas/o1"), { estado: "acordada", acordada: 2, reservada: true });
  b.set(d("juegoSaldos/Beto"), { saldo: 47000000, op: "7" }, { merge: true });
  b.update(d("juegoEquipos/Beto"), { alineacion: al, op: "7" });
  b.set(...parte(d, 7, { tipo: "reserva", autor: "Ana", otro: "Beto", precio: 3000000, ref: "o1", delta: { Beto: -3000000 } }));
});
await prueba("aceptar una oferta cambiando la formación del que ofreció", "fallar", () => aceptarOfertaCon({ titulares: [9], banquillo: [], formacion: "5-4-1" }));
const guardarOnce = al => updateDoc(doc(A(), P("juegoEquipos/Ana")), { alineacion: al });
await prueba("guardar tu once completo", "pasar", () => guardarOnce({ formacion: "4-4-2", titulares: Array.from({ length: 11 }, (_, i) => String(i)), banquillo: ["20", "21", "22", "23", "24"], capitan: "3" }));
for (const [nombre, al] of [["titulares que no son una lista", { ...ONCE, titulares: "x" }], ["banquillo que no es una lista", { ...ONCE, banquillo: {} }], ["un once que no es un once", 5],
  ["12 titulares", { ...ONCE, titulares: Array(12).fill("7") }], ["una formación que no es texto", { ...ONCE, formacion: {} }]])
  await prueba(`guardar ${nombre}`, "fallar", () => guardarOnce(al));
await prueba("crear tu equipo con un once roto", "fallar", () => lote(C(), (b, d) => {
  b.set(d("juegoEquipos/Ceci"), { inicio: "vacio", pideAleatorio: false, creado: 1, total: 0, jornadas: 0, cambiosUsados: 0, alineacion: { titulares: "", banquillo: [] } });
  b.set(d("juegoSaldos/Ceci"), { saldo: 50000000 });
}));

console.log("\nAvisos, votos y tamaños");
const anuncio = extra => ({ tipo: "clausulazo", jugador: "7", autor: "Beto", otro: "Ana", cantidad: 1500000, publico: true, avisado: false, ts: Date.now(), texto: "Beto clausula a X", titulo: "¡Clausulazo!", para: ["Ana"], tab: "equipo", ...extra });
const avisar = (db, datos) => setDoc(doc(db, P("juegoEventos/n1")), datos);
// El clausulazo con su anuncio en la misma escritura, como la app.
const clausulazoAnunciado = extra => lote(B(), (b, d) => {
  b.set(d("juegoFichajes/7"), { id: "7", dueno: "Beto", compra: 1500000, fecha: 2, clausulaBase: 2250000, subidas: 0, invertido: 0, blindadoHasta: Date.now() + 864e5, cesion: null, origen: "clausulazo", anterior: "Ana" });
  b.set(d("juegoSaldos/Beto"), { saldo: 48500000, op: "7" }, { merge: true });
  b.set(d("juegoSaldos/Ana"), { saldo: 51500000, op: "7" }, { merge: true });
  b.set(...parte(d, 7, { tipo: "clausulazo", autor: "Beto", otro: "Ana", precio: 1500000, delta: { Beto: -1500000, Ana: 1500000 } }));
  for (const m of ["Beto", "Ana"]) b.set(d("juegoMovs/m" + m), { member: m, cantidad: m === "Ana" ? 1500000 : -1500000, concepto: "Clausulazo", tipo: "clausulazo", ts: 1 });
  b.set(d("juegoEventos/n1"), anuncio(extra));
});
await prueba("clausulazo con su anuncio y sus movimientos", "pasar", () => clausulazoAnunciado({}));
await prueba("clausulazo anunciado con otro importe", "fallar", () => clausulazoAnunciado({ cantidad: 90000000 }));
await prueba("anunciar un clausulazo que no existe", "fallar", () => avisar(B(), anuncio({})));
await prueba("anunciar un cierre de jornada inventado", "fallar", () => avisar(B(), anuncio({ tipo: "jornada" })));
await prueba("un aviso con un título inventado", "fallar", () => avisar(B(), anuncio({ tipo: "oferta", titulo: "Mercado cerrado" })));
await prueba("un aviso con fecha futura", "fallar", () => avisar(B(), anuncio({ tipo: "oferta", titulo: "Oferta por tu jugador", ts: Date.now() + 864e5 })));
for (const [tipo, titulo] of [["propuesta", "Nueva votación"], ["cesion-oferta", "Te ofrecen una cesión"], ["oferta-si", "Oferta aceptada"], ["oferta-no", "Oferta rechazada"], ["oferta-no", "Oferta en el aire"]])
  await prueba(`aviso de la app: ${titulo}`, "pasar", () => avisar(B(), { tipo, autor: "Beto", titulo, texto: "x", publico: false, avisado: false, ts: Date.now(), tab: "equipo" }));
await prueba("blindaje más largo que el de la liga", "fallar", () => clausulazoCon({ blindadoHasta: Date.now() + 6 * 864e5 }, { titulares: [], banquillo: [] }));
await prueba("blindaje de 72 h en una liga de 72 h", "pasar", async () => {
  await env.withSecurityRulesDisabled(ctx => updateDoc(doc(ctx.firestore(), P("juego/config")), { blindajeHoras: 72 }));
  return clausulazoCon({ blindadoHasta: Date.now() + 72 * 36e5 }, { titulares: [], banquillo: [] });
});
await prueba("votar con el plazo vencido", "fallar", async () => {
  await env.withSecurityRulesDisabled(ctx => updateDoc(doc(ctx.firestore(), P("juegoPropuestas/p1")), { plazo: Date.now() - 1000 }));
  return updateDoc(doc(B(), P("juegoPropuestas/p1")), { "votos.Beto": true, ultimoVoto: "Beto" });
});
const proponer = extra => setDoc(doc(C(), P("juegoPropuestas/p5")), { autor: "Ceci", titulo: "x", texto: "", cambio: null, estado: "abierta", votos: { Ceci: true }, creada: Date.now(), plazo: Date.now() + 864e5, ...extra });
await prueba("proponer un cambio de regla como la app", "pasar", () => proponer({ cambio: { clave: "blindajeHoras", valor: 48 } }));
await prueba("proponer con un texto enorme", "fallar", () => proponer({ texto: "x".repeat(5000) }));
await prueba("proponer con un cambio enorme", "fallar", () => proponer({ cambio: { clave: "x".repeat(5000), valor: 1 } }));
await prueba("guardar una invitación enorme", "fallar", () => updateDoc(doc(B(), "ligas", L), { invitacion: "x".repeat(5000) }));
const entrarComo = n => lote(X(), (b, d) => {
  b.update(doc(X(), "ligas", L), new FieldPath("miembros", n), { uids: ["extrano"], color: "#112233", admin: false, unido: Date.now(), pin: true }, "uids", arrayUnion("extrano"), "acceso", n);
  b.set(d("claves/" + n), { h: "a".repeat(64), creada: serverTimestamp() });
});
await prueba("entrar con un nombre normal con espacios y tildes", "pasar", () => entrarComo("José Ángel Ñ 2"));
await prueba("entrar con un nombre enorme", "fallar", () => entrarComo("N".repeat(200)));
await prueba("entrar con un punto en el nombre", "fallar", () => entrarComo("Ana.uids"));
await prueba("ofrecer una cesión como la app", "pasar", () => setDoc(doc(A(), P("juegoCesiones/c9")), { de: "Ana", a: "Beto", playerId: "7", dias: 7, precio: 0, estado: "pendiente", ts: Date.now() }));
await prueba("ofrecer una cesión con campos de más", "fallar", () => setDoc(doc(A(), P("juegoCesiones/c9")), { de: "Ana", a: "Beto", playerId: "7", dias: 7, precio: 0, estado: "pendiente", ts: 1, extra: 1 }));

await fin();
