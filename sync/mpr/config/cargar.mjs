// Carga las configuraciones versionadas del MPR (pesos del bloque defensivo y xG) desde sus JSON.
import { readFileSync } from "node:fs";

const leer = ruta => JSON.parse(readFileSync(new URL(ruta, import.meta.url), "utf8"));

export const cargarConfig = () => ({ defensa: leer("./defensa-v1.json"), xg: leer("./xg-v1.json") });
