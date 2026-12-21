// Configuración pública del proyecto de Firebase (no es secreta).
import { initializeApp } from "firebase/app";
import { activarAppCheck } from "./appCheck.js";
import { connectAuthEmulator, getAuth } from "firebase/auth";
import { connectFirestoreEmulator, initializeFirestore, persistentLocalCache, persistentMultipleTabManager } from "firebase/firestore";

// Modo emulador (solo en la build de capturas, VITE_EMULADOR=1): datos de prueba locales, nunca los reales.
const EMULADOR = import.meta.env.VITE_EMULADOR === "1";

const firebaseConfig = {
  apiKey: "AIzaSyBUQFeG2ntK8Y3vBbhMQkgNADXUS7W-fjI",
  authDomain: "clausulas-mister.firebaseapp.com",
  projectId: EMULADOR ? "demo-liguilla" : "clausulas-mister",
  storageBucket: "clausulas-mister.firebasestorage.app",
  messagingSenderId: "956715874775",
  appId: "1:956715874775:web:13a893dbca359db8cd3392"
};

export const app = initializeApp(firebaseConfig);
// Antes de usar la base de datos: si hay clave de App Check, las peticiones llevan su token.
activarAppCheck(app, { emulador: EMULADOR });
export const auth = getAuth(app);
// Copia local en el móvil (IndexedDB): al volver a abrir la app, las escuchas parten de lo guardado y
// Firestore solo cobra lo que ha cambiado desde entonces, en vez de leerlo todo otra vez.
export const db = initializeFirestore(app, { localCache: persistentLocalCache({ tabManager: persistentMultipleTabManager() }) });
if (EMULADOR) {
  connectAuthEmulator(auth, "http://127.0.0.1:9099", { disableWarnings: true });
  connectFirestoreEmulator(db, "127.0.0.1", 8080);
}
