// Estado médico de un jugador a partir del texto de `les` de pool/actual (la app de cláusulas guarda solo ese
// texto, sin distinguir lesión de duda). La duda se reconoce por palabras del texto: es una aproximación.

const DUDA = /\b(duda|dudas|dudoso|dudosa|molestia|molestias|tocado|tocada|probable|a la espera)\b/i;

// «lesion» (hay texto y no es duda), «duda» (el texto habla de duda o molestias) o null (sano).
export function tipoLesion(les) {
  const t = typeof les === "string" ? les.trim() : les ? "Lesionado" : "";
  if (!t) return null;
  return DUDA.test(t) ? "duda" : "lesion";
}
