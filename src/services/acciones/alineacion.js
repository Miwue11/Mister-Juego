// Alineación: guardarla y el cambio en directo con el comodín.
import { runTransaction, setDoc, updateDoc } from "firebase/firestore";
import { db } from "../../config/firebase.js";
import { UserError } from "../../lib/errors.js";
import { FORMACIONES, validarAlineacion } from "../../../shared/reglas.js";

// Acciones de alineación, con los ayudantes de la liga (c).
export function accionesAlineacion(c) {
  const { doc, eqRef, sRef, saldoDe } = c;
  // privada: va al borrador que solo ve su dueño (preparado para la jornada siguiente).
  async function guardarAlineacion(me, al, plantilla, bloqueada, privada) {
    if (bloqueada) throw new UserError("Jornada en juego: la alineación está bloqueada");
    if (!FORMACIONES.includes(al.formacion)) throw new UserError("Formación no válida");
    const err = validarAlineacion(al, plantilla);
    if (err) throw new UserError(err);
    const alineacion = { formacion: al.formacion, titulares: al.titulares, banquillo: al.banquillo, capitan: al.capitan || null };
    await (privada ? setDoc(doc(db, "juegoBorradores", me), { alineacion }) : updateDoc(eqRef(me), { alineacion }));
  }

  // El comodín: con la jornada en marcha, cambia cualquier titular (también el que ya jugó) por otro de su puesto.
  async function cambioEnDirecto(me, numero, sale, entra, comodines = 1) {
    await runTransaction(db, async t => {
      const jr = doc(db, "juegoJornadas", String(numero));
      const js = await t.get(jr); const e = await t.get(eqRef(me)); const s = await t.get(sRef(me));
      const usados = e.data()?.cambiosUsados || 0;
      if (usados >= comodines) throw new UserError(comodines === 1 ? "Ya has usado tu comodín de la temporada" : "Ya has usado tus comodines de la temporada");
      const al = js.data()?.alineaciones?.[me];
      if (!al || js.data().cerrada) throw new UserError("No hay jornada en marcha");
      if (al.cero || saldoDe(s) < 0) throw new UserError("En negativo no puedes cambiar la alineación");
      if (!al.titulares.includes(sale) || al.titulares.includes(entra) || !al.plantilla.includes(entra)) throw new UserError("Cambio no válido");
      if (al.posiciones[sale] !== al.posiciones[entra]) throw new UserError("Tiene que ser del mismo puesto");
      const nueva = { ...al, titulares: al.titulares.map(x => (x === sale ? entra : x)), banquillo: al.banquillo.filter(x => x !== entra), capitan: al.capitan === sale ? null : al.capitan };
      t.update(jr, { [`alineaciones.${me}`]: nueva, ultimoCambio: me });
      const base = e.data()?.alineacion || {};
      // El cambio se arrastra al once público si sigue como el fijado; lo preparado aparte no se toca.
      const intacto = JSON.stringify(base.titulares || []) === JSON.stringify(al.titulares);
      t.update(eqRef(me), { cambiosUsados: usados + 1, cambio: { jornada: numero, sale, entra, ts: Date.now() },
        ...(intacto && { alineacion: { ...base, titulares: nueva.titulares, banquillo: (base.banquillo || []).filter(x => x !== entra), capitan: base.capitan === sale ? null : (base.capitan || null) } }) });
    });
  }
  return { guardarAlineacion, cambioEnDirecto };
}
