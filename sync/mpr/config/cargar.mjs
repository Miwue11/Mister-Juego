// Carga las configuraciones versionadas del MPR (bloque defensivo, xG, MPR completo y referencias históricas) desde sus JSON.
import { readFileSync } from "node:fs";

const leer = ruta => JSON.parse(readFileSync(new URL(ruta, import.meta.url), "utf8"));

export const cargarConfig = () => ({ defensa: leer("./defensa-v1.json"), xg: leer("./xg-v1.json"), completo: leer("./completo-v1.json"), puntos: leer("./puntos-v1.json"), referencias: leer("./referencias-v1.json").perfiles });
