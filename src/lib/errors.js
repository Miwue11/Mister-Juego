// Traduce errores de Firebase a mensajes para el usuario.
export class UserError extends Error {}

// Mensaje de error entendible para el usuario.
export function friendlyError(e) {
  if (e instanceof UserError) return e.message;
  if (e?.code === "permission-denied") return "No se ha podido guardar: algo ha cambiado. Cierra la app, vuelve a abrirla y prueba otra vez.";
  if (e?.code === "resource-exhausted") return "Se ha superado el límite gratuito de Firebase por hoy.";
  if (e?.code === "unavailable") return "Sin conexión. Inténtalo de nuevo en un momento.";
  return "No se pudo guardar. Inténtalo de nuevo.";
}
