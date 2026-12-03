// Aviso discreto en el inicio cuando los datos de Mister no llegan: la sesión ha caído (se usa el respaldo de
// FutbolFantasy para valores y cierre de jornadas) o caduca en menos de 3 días.
const DIA = 864e5;

// Aviso, o nada si todo va bien.
export function AvisoDatos({ j }) {
  const caduca = j.misterCaduca && j.misterCaduca - Date.now() < 3 * DIA ? j.misterCaduca : null;
  if (j.misterOk && j.fuenteValores !== "futbolfantasy" && !caduca) return null;
  const texto = !j.misterOk || j.fuenteValores === "futbolfantasy"
    ? "Sin conexión con Mister: los valores y el cierre de jornadas siguen con datos de FutbolFantasy hasta que se renueve la sesión."
    : `La sesión de Mister caduca el ${new Date(caduca).toLocaleDateString("es-ES", { day: "numeric", month: "short", timeZone: "Europe/Madrid" })}: renuévala para que todo siga al día.`;
  return <p className="alert aviso-datos" role="status"><span>{texto}</span></p>;
}
