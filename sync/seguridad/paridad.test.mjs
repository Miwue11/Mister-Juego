// Equivalencia entre la app y las reglas de la base de datos.
// Las fórmulas de dinero y los límites de las opciones están escritos dos veces: en shared/reglas.js
// (lo que calcula la app y el árbitro) y en firestore.rules (lo que la base de datos deja escribir).
// Aquí se generan muchos casos al azar y se comprueba que las reglas aceptan justo lo que calcula
// la app y rechazan lo que se pasa por una unidad. Si alguien cambia una sin la otra, esto falla.
import { doc, increment, setDoc, updateDoc } from "firebase/firestore";
import { OPCIONES, clausulaBaseDe, clausulaDe, costeSubida, devolucionBajada } from "../../shared/reglas.js";
import { A, B, P, env, fin, lote, parte, prueba } from "./entorno.mjs";

// Generador con semilla: los mismos casos en cada ejecución (si falla, se puede repetir).
let semilla = 20261201;
const azar = () => ((semilla = (semilla * 1103515245 + 12345) % 2147483648) / 2147483648);
const entre = (a, b) => a + Math.floor(azar() * (b - a + 1));
const preparar = datos => env.withSecurityRulesDisabled(async ctx => {
  const db = ctx.firestore();
  for (const [ruta, d] of Object.entries(datos)) await setDoc(doc(db, P(ruta)), d, { merge: true });
});

console.log("\nCláusula: precio del clausulazo y nueva cláusula base");
for (let i = 0; i < 25; i++) {
  const c = { clausulaPct: entre(110, 300), subidaPct: entre(5, 50) };
  const v = entre(1, 800) * 100000 + entre(0, 99999);
  const f = { id: 7, dueno: "Ana", compra: v, fecha: 1, clausulaBase: clausulaBaseDe(v, entre(1, 900) * 100000, c), subidas: entre(0, 4), invertido: 0, blindadoHasta: 0, cesion: null };
  const precio = clausulaDe(f, v, c);
  const base = clausulaBaseDe(precio, v, c);
  const caso = (p, b) => async () => {
    await preparar({ "juego/config": c, "juego/valores": { valor: { "7": v } }, "juegoFichajes/7": f, "juegoSaldos/Beto": { saldo: 2e9 } });
    await lote(B(), (bt, d) => {
      bt.set(d("juegoFichajes/7"), { id: 7, dueno: "Beto", compra: p, fecha: 2, clausulaBase: b, subidas: 0, invertido: 0, blindadoHasta: Date.now() + 864e5, cesion: null, origen: "clausulazo" });
      bt.set(d("juegoSaldos/Beto"), { saldo: increment(-p), op: "7" }, { merge: true });
      bt.set(d("juegoSaldos/Ana"), { saldo: increment(p), op: "7" }, { merge: true });
      bt.update(d("juegoEquipos/Ana"), { alineacion: { titulares: [], banquillo: [] }, op: "7" });
      bt.set(...parte(d, 7, { tipo: "clausulazo", autor: "Beto", otro: "Ana", precio: p, delta: { Beto: -p, Ana: p } }));
    });
  };
  const nombre = `${c.clausulaPct} % +${c.subidaPct} % · valor ${v} · ${f.subidas} subidas`;
  await prueba(`${nombre}: precio de la app`, "pasar", caso(precio, base));
  await prueba(`${nombre}: un euro menos`, "fallar", caso(precio - 1, base));
  await prueba(`${nombre}: base nueva +1`, "fallar", caso(precio, base + 1));
}

console.log("\nSubir y bajar la cláusula");
for (let i = 0; i < 12; i++) {
  const baseC = entre(1, 900) * 100000 + entre(0, 99999);
  const n = entre(0, 4);
  const v = entre(1, 600) * 100000;
  const f = { id: 7, dueno: "Ana", compra: 1, fecha: 1, clausulaBase: baseC, subidas: n, invertido: 0, blindadoHasta: 0, cesion: null };
  const C = {}; // config por defecto (150 % y +20 % por subida)
  const sube = coste => async () => {
    await preparar({ "juego/valores": { valor: { "7": v } }, "juegoFichajes/7": f, "juegoSaldos/Ana": { saldo: 2e9 } });
    await lote(A(), (b, d) => {
      b.update(d("juegoFichajes/7"), { subidas: n + 1, invertido: coste });
      b.set(d("juegoSaldos/Ana"), { saldo: increment(-coste), op: "7" }, { merge: true });
      b.set(...parte(d, 7, { tipo: "subida", autor: "Ana", precio: coste, delta: { Ana: -coste } }));
    });
  };
  const coste = costeSubida(f, v, C, n);
  await prueba(`subida ${n + 1} sobre ${baseC}: coste de la app`, "pasar", sube(coste));
  await prueba(`subida ${n + 1} sobre ${baseC}: un euro menos`, "fallar", sube(coste - 1));
  if (n > 0) {
    const vuelve = devolucionBajada(f, v, C, n);
    const invertido = costeSubida(f, v, C, n - 1) + entre(0, 1e6);
    const baja = p => async () => {
      await preparar({ "juego/valores": { valor: { "7": v } }, "juegoFichajes/7": { ...f, invertido }, "juegoSaldos/Ana": { saldo: 0 } });
      await lote(A(), (b, d) => {
        b.update(d("juegoFichajes/7"), { subidas: n - 1, invertido: Math.max(0, invertido - costeSubida(f, v, C, n - 1)) });
        b.set(d("juegoSaldos/Ana"), { saldo: increment(p), op: "7" }, { merge: true });
        b.set(...parte(d, 7, { tipo: "bajada", autor: "Ana", precio: p, delta: { Ana: p } }));
      });
    };
    await prueba(`bajada de ${n} sobre ${baseC}: devolución de la app`, "pasar", baja(vuelve));
    await prueba(`bajada de ${n} sobre ${baseC}: un euro más`, "fallar", baja(vuelve + 1));
  }
}

console.log("\nVenta inmediata a la máquina");
for (let i = 0; i < 15; i++) {
  const pct = entre(50, 100);
  const v = entre(1, 800) * 100000 + entre(0, 99999);
  const precio = Math.round(v * pct / 100); // la misma cuenta que acciones.js (ventaInmediata)
  const vende = p => async () => {
    await preparar({ "juego/config": { ventaPct: pct, ventaInmediata: true }, "juego/valores": { valor: { "7": v } } });
    await lote(A(), (b, d) => {
      b.delete(d("juegoFichajes/7"));
      b.set(d("juegoSaldos/Ana"), { saldo: increment(p), op: "7" }, { merge: true });
      b.update(d("juegoEquipos/Ana"), { alineacion: { titulares: [], banquillo: [] }, op: "7" });
      b.set(...parte(d, 7, { tipo: "venta", autor: "Ana", precio: p, delta: { Ana: p } }));
    });
  };
  await prueba(`venta al ${pct} % de ${v}: precio de la app`, "pasar", vende(precio));
  await prueba(`venta al ${pct} % de ${v}: un euro más`, "fallar", vende(precio + 1));
}

console.log("\nLímites de las opciones de la liga (los de la app = los de las reglas)");
const enEspera = () => env.withSecurityRulesDisabled(ctx => updateDoc(doc(ctx.firestore(), P("juego/config")), { estado: "espera" }));
const opcion = (k, v) => async () => { await enEspera(); await setDoc(doc(A(), P("juego/config")), { opciones: { [k]: v }, cambiadaPor: "Ana" }, { merge: true }); };
for (const [k, o] of Object.entries(OPCIONES)) {
  if (o.tipo === "bool") {
    await prueba(`${k}: sí`, "pasar", opcion(k, true));
    await prueba(`${k}: un texto`, "fallar", opcion(k, "si"));
  } else if (o.tipo === "sel") {
    for (const x of Object.keys(o.valores)) await prueba(`${k}: ${x}`, "pasar", opcion(k, x));
    await prueba(`${k}: valor que no existe`, "fallar", opcion(k, "otro"));
  } else {
    const paso = o.tipo === "millones" ? o.paso : 1;
    await prueba(`${k}: mínimo de la app (${o.min})`, "pasar", opcion(k, o.min));
    await prueba(`${k}: máximo de la app (${o.max})`, "pasar", opcion(k, o.max));
    await prueba(`${k}: por debajo del mínimo`, "fallar", opcion(k, o.min - paso));
    await prueba(`${k}: por encima del máximo`, "fallar", opcion(k, o.max + paso));
  }
}

await fin();
