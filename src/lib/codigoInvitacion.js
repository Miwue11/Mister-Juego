// Código de liga dentro de un texto pegado: el mensaje completo de la invitación («Código: K7P2QX») o solo el código.
const CODIGO = /\b[A-HJ-NP-Z2-9]{6}\b/i;
export function codigoDeTexto(texto) {
  const t = String(texto || "");
  const marcado = t.match(/c[oó]digo\s*:?\s*([A-Za-z0-9]{6})\b/i);
  if (marcado) return marcado[1].toUpperCase();
  const suelto = t.trim().replace(/\s+/g, "");
  if (/^[A-Za-z0-9]{6}$/.test(suelto)) return suelto.toUpperCase();
  return t.match(CODIGO)?.[0].toUpperCase() || "";
}
