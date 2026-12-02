// App Check: hace que solo esta app (la web y el APK, que la abre) pueda hablar con Firebase, no
// programas de fuera que copien la configuración pública para gastar lecturas a tu costa.
// Está APAGADO hasta que exista la clave de reCAPTCHA Enterprise (variable APPCHECK_KEY del repositorio,
// ver docs/APP-CHECK.md). Sin clave no hace nada, así que no puede romper la app.
import { initializeAppCheck, ReCaptchaEnterpriseProvider } from "firebase/app-check";

// Activa App Check en la app de Firebase si hay clave y no estamos en el emulador de las capturas.
export function activarAppCheck(app, { emulador = false } = {}) {
  const clave = import.meta.env.VITE_APPCHECK_KEY;
  if (!clave || emulador) return null;
  try {
    return initializeAppCheck(app, { provider: new ReCaptchaEnterpriseProvider(clave), isTokenAutoRefreshEnabled: true });
  } catch (e) {
    // Si falla (navegador raro, bloqueador…), la app sigue: mientras App Check no se exija en la
    // consola, Firebase acepta las peticiones sin token.
    console.warn("App Check no se pudo activar:", e?.message);
    return null;
  }
}
