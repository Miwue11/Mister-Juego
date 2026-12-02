// Hora de la próxima tanda de ofertas de la liga, en texto («17:00»).
import { proximaTandaOfertas } from "../../shared/reglas.js";

// Hora (Madrid) de la próxima tanda de ofertas de la liga: "5:00" o "17:00".
export const horaTanda = (ts = Date.now()) =>
  new Date(proximaTandaOfertas(ts)).toLocaleTimeString("es-ES", { timeZone: "Europe/Madrid", hour: "numeric", minute: "2-digit" });
