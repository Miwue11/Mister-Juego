// Conexión del árbitro a Firestore con la cuenta de servicio (secreto FIREBASE_SERVICE_ACCOUNT).
import admin from "firebase-admin";

export function initDb() {
  if (!process.env.FIREBASE_SERVICE_ACCOUNT) throw new Error("Falta el secreto FIREBASE_SERVICE_ACCOUNT");
  if (!admin.apps.length) admin.initializeApp({ credential: admin.credential.cert(JSON.parse(process.env.FIREBASE_SERVICE_ACCOUNT)) });
  return admin.firestore();
}
