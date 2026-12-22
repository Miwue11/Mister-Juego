// Conexión del árbitro a Firestore con la cuenta de servicio (secreto FIREBASE_SERVICE_ACCOUNT).
// En la prueba de humo (emulador local y proyecto «demo-…») va sin cuenta y nunca toca datos reales.
import admin from "firebase-admin";
import { protegerRegistro } from "./registro.mjs";

// ¿Corre contra el emulador de un proyecto de prueba?
const enEmulador = () => !!process.env.FIRESTORE_EMULATOR_HOST && /^demo-/.test(process.env.GCLOUD_PROJECT || "");

export function initDb() {
  protegerRegistro(); // antes de leer nada: los registros de Actions son públicos
  if (enEmulador()) {
    if (!admin.apps.length) admin.initializeApp({ projectId: process.env.GCLOUD_PROJECT });
    return admin.firestore();
  }
  if (!process.env.FIREBASE_SERVICE_ACCOUNT) throw new Error("Falta el secreto FIREBASE_SERVICE_ACCOUNT");
  if (!admin.apps.length) admin.initializeApp({ credential: admin.credential.cert(JSON.parse(process.env.FIREBASE_SERVICE_ACCOUNT)) });
  return admin.firestore();
}
