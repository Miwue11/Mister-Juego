// Solo se aceptan imágenes del CDN de Mister.
import { MISTER_CDN } from "../../config/constants.js";

// Solo vale una URL de imagen del CDN de Mister (las demás se ignoran).
export const cdn = u => (typeof u === "string" && u.startsWith(MISTER_CDN) ? u : null);
