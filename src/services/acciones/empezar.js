// Empezar en una liga: plantilla vacía o aleatoria, y la reelección por el arreglo del 1 de diciembre.
import { runTransaction, updateDoc } from "firebase/firestore";
import { db } from "../../config/firebase.js";
import { UserError } from "../../lib/errors.js";

// Acciones de inicio, con los ayudantes de la liga (c).
export function accionesEmpezar(c) {
  const { eqRef, sRef, cobra, mov } = c;
  // Vacío: empiezas con el saldo inicial. Aleatorio: el árbitro sortea los 15 jugadores y los cobra
  // en su siguiente pasada (unos minutos), para que nadie pueda elegirse la plantilla desde el móvil.
  async function empezar(me, modo, j) {
    const c = j.config;
    await runTransaction(db, async t => {
      const e = await t.get(eqRef(me));
      if (e.exists()) throw new UserError("Ya has empezado");
      const ahora = Date.now();
      t.set(sRef(me), { saldo: c.saldoInicial });
      t.set(eqRef(me), {
        inicio: modo === "aleatorio" ? "aleatorio" : "vacio", pideAleatorio: modo === "aleatorio",
        creado: ahora, total: 0, jornadas: 0, cambiosUsados: 0,
        alineacion: { formacion: "4-4-2", titulares: [], banquillo: [], capitan: null }
      });
      mov(t, me, c.saldoInicial, "Saldo inicial", "inicio");
    });
  }

  // Arreglo del fallo de la plantilla aleatoria (1 dic 2026): volver a elegir una sola vez.
  const reelegir = (me, aleatorio) => updateDoc(eqRef(me), aleatorio ? { inicio: "aleatorio", pideAleatorio: true, reelegido: true } : { reelegido: true });
  return { empezar, reelegir };
}
