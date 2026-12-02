// Sesión anónima de Firebase: cada móvil/navegador tiene su propio id.
import { onAuthStateChanged, signInAnonymously } from "firebase/auth";
import { auth } from "../config/firebase.js";

// Avisa con el id de la sesión; si no hay, entra como anónimo.
export function watchSession(onUser, onError) {
  return onAuthStateChanged(auth, user => {
    if (user) {
      // En la build de capturas, el script necesita saber el id para meterlo en la liga de prueba.
      if (import.meta.env.VITE_EMULADOR === "1") window.__uid = user.uid;
      onUser(user.uid);
    }
    else signInAnonymously(auth).catch(onError);
  });
}
