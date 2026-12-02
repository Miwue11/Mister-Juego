// Votaciones para cambiar las reglas de la liga.
import { runTransaction, updateDoc } from "firebase/firestore";
import { db } from "../../config/firebase.js";
import { UserError } from "../../lib/errors.js";

// Acciones de votaciones, con los ayudantes de la liga (c).
export function accionesVotaciones(c) {
  const { doc, collection, evento } = c;
  async function proponer(me, { titulo, texto, cambio }, horas) {
    if (!titulo?.trim()) throw new UserError("Ponle un título");
    await runTransaction(db, async t => {
      t.set(doc(collection(db, "juegoPropuestas")), {
        autor: me, titulo: titulo.trim(), texto: (texto || "").trim(), cambio: cambio || null,
        creada: Date.now(), plazo: Date.now() + horas * 36e5, votos: { [me]: true }, estado: "abierta"
      });
      evento(t, { tipo: "propuesta", autor: me, titulo: "Nueva votación", texto: `${me} propone: ${titulo.trim()}`, tab: "votos" });
    });
  }

  const votar = (me, id, si) => updateDoc(doc(db, "juegoPropuestas", id), { [`votos.${me}`]: si, ultimoVoto: me });
  return { proponer, votar };
}
