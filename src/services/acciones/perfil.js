// Perfil de cada miembro en la liga: su foto (juegoPerfiles/{nombre}). Solo la cambia su dueño.
import { deleteDoc, setDoc } from "firebase/firestore";
import { db } from "../../config/firebase.js";

// Acciones del perfil, con los ayudantes de la liga (c).
export function accionesPerfil(c) {
  const ref = m => c.doc(db, "juegoPerfiles", m);
  // Guarda la foto (data:image/jpeg… ya reducida) o la quita si es null.
  async function cambiarFoto(me, foto) {
    if (!foto) return deleteDoc(ref(me));
    return setDoc(ref(me), { foto, actualizado: Date.now() });
  }
  return { cambiarFoto };
}
