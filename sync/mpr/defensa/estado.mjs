// Estado de la nota defensiva: «disponible» (datos completos), «pendiente» (faltan datos: no hay nota, no se penaliza)
// y «corregido» (la nota ya publicada cambió porque el proveedor corrigió sus datos).
// Distingue un cero real (la estadística llegó y vale 0) de un dato no disponible (null o ausente).

// Campos de la entrada que faltan (null/undefined) entre los exigidos.
export const camposFaltantes = (estadisticas, requeridos) => requeridos.filter(k => estadisticas?.[k] == null);

export function estadoInicial({ minutos, faltantes }) {
  return minutos == null || faltantes.length ? "pendiente" : "disponible";
}

// Compara con la nota guardada antes: si era disponible y la bruta cambió, pasa a «corregido».
export function marcarCorreccion(previo, nuevo) {
  if (!previo || previo.estado === "pendiente" || nuevo.estado !== "disponible") return nuevo;
  return previo.bruta !== nuevo.bruta ? { ...nuevo, estado: "corregido", brutaAnterior: previo.bruta } : nuevo;
}
