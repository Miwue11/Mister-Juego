// Aviso discreto del guardado automático, junto a la formación.
const TEXTO = { guardando: "Guardando…", guardado: "Guardado", error: "No se ha guardado" };

export function EstadoGuardado({ estado }) {
  return <span className={`guardado ${estado === "error" ? "mal" : ""}`} role="status">{TEXTO[estado]}</span>;
}
