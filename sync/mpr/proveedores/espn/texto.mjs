// Utilidades de texto del adaptador de ESPN: nombres sin tildes y minutos de las jugadas ("62'", "90'+2'").

export const normalizar = s => String(s || "").normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().replace(/\s+/g, " ").trim();

// Orden de una jugada para saber qué pasó antes. El minuto solo no basta: el descuento de la primera parte (45+3 = 48) va antes
// que un cambio del descanso (45, segunda parte), así que se coloca entre el 44 y el 45.
export function ordenDe(jugada) {
  const m = String(jugada?.time?.displayValue || "").match(/^(\d+)'?(?:\+(\d+)'?)?/);
  if (!m) return null;
  const base = +m[1], extra = m[2] ? +m[2] : 0;
  const parte = jugada.play?.period?.number ?? (base <= 45 ? 1 : 2);
  return parte === 1 && base >= 45 ? 44.5 + extra / 1000 : base + extra;
}

// "62'" → 62; "90'+2'" → 92; sin minuto legible → null.
export function minutoDe(texto) {
  const m = String(texto || "").match(/^(\d+)'?(?:\+(\d+)'?)?/);
  return m ? +m[1] + (m[2] ? +m[2] : 0) : null;
}
