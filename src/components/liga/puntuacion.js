// Cuentas del editor del sistema de puntuación por grupos, como una operación: cada grupo vale un % del
// total y dentro cada fuente un % del grupo. Los grupos tienen que sumar 100 y cada grupo por dentro también.

// Reparte 100 entre las claves a partes iguales (lo que sobra va a las primeras).
export const igualar = claves => {
  const n = claves.length, base = Math.floor(100 / n);
  return Object.fromEntries(claves.map((k, i) => [k, base + (i < 100 - base * n ? 1 : 0)]));
};
// Copia editable de los grupos de un esquema.
export const copia = e => e.grupos.map(g => ({ peso: g.peso, fuentes: { ...g.fuentes } }));
// Lo que escribe el usuario como porcentaje entero entre 0 y 100.
export const porcentaje = v => Math.max(0, Math.min(100, Math.round(+v || 0)));
// Suma de los % de las fuentes de un grupo.
export const sumaDentro = g => Object.values(g.fuentes).reduce((a, b) => a + (+b || 0), 0);
// Suma de los pesos de los grupos.
export const totalGrupos = grupos => grupos.reduce((a, g) => a + (+g.peso || 0), 0);
// ¿Se puede guardar? Grupos que suman 100 y cada uno con fuentes que suman 100.
export const esValida = grupos => totalGrupos(grupos) === 100 && grupos.length > 0 && grupos.every(g => Object.keys(g.fuentes).length && sumaDentro(g) === 100);
// Esquema que se guarda: solo los grupos con peso y fuentes.
export const esquemaDe = grupos => ({ grupos: grupos.filter(g => +g.peso > 0 && Object.keys(g.fuentes).length) });
