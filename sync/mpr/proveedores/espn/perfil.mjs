// Perfil táctico de un jugador desde su puesto en el once de ESPN (`position.abbreviation`) y la formación del equipo.
// Solo se usan las abreviaturas vistas en un partido real (G, CD, CD-L, CD-R, CM-L, CM-R, LM, RM, F, CF-L, CF-R);
// el resto de nombres usuales (LB, RB, LWB, RWB, DM, AM, LW, RW) son supuestos sin comprobar y un puesto desconocido da null.
// Con defensa de 3 o 5, LM/RM son carrileros (laterales); con defensa de 4, extremos.

const CENTRALES = new Set(["CD", "CD-L", "CD-R"]);
const LATERALES = new Set(["LB", "RB", "LWB", "RWB"]);
const MEDIOS = new Set(["CM", "CM-L", "CM-R"]);
const DEFENSIVOS = new Set(["DM", "CDM", "DM-L", "DM-R"]);
const MEDIAPUNTAS = new Set(["AM", "CAM", "AM-L", "AM-R"]);
const EXTREMOS = new Set(["LW", "RW"]);
const DELANTEROS = new Set(["F", "CF", "CF-L", "CF-R", "ST"]);

export function perfilDe(puesto, formacion) {
  if (puesto === "G") return "portero";
  if (CENTRALES.has(puesto)) return "central";
  if (LATERALES.has(puesto)) return "lateral";
  if (DEFENSIVOS.has(puesto)) return "mediocentroDefensivo";
  if (MEDIOS.has(puesto)) return "mediocentro";
  if (MEDIAPUNTAS.has(puesto)) return "mediapunta";
  if (EXTREMOS.has(puesto)) return "extremo";
  if (DELANTEROS.has(puesto)) return "delantero";
  if (puesto === "LM" || puesto === "RM") return /^[35]/.test(formacion || "") ? "lateral" : "extremo";
  return null;
}
