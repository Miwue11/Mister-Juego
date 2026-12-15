// Utilidades de texto del adaptador de ESPN: nombres sin tildes y minutos de las jugadas ("62'", "90'+2'").

export const normalizar = s => String(s || "").normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().replace(/\s+/g, " ").trim();

// "62'" → 62; "90'+2'" → 92; sin minuto legible → null.
export function minutoDe(texto) {
  const m = String(texto || "").match(/^(\d+)'?(?:\+(\d+)'?)?/);
  return m ? +m[1] + (m[2] ? +m[2] : 0) : null;
}
