// Altas y bajas de LaLiga a mitad de temporada, a partir de la lista de jugadores de Mister (pool/actual).
// El árbitro guarda en pool/registro: { conocidos: [ids], altas: { id: desde }, faltan: { id: desde }, tamano }.

export const DIAS_NUEVO = 30;                 // un fichaje puede salir al mercado, valga lo que valga, estos días
export const HORAS_CONFIRMAR_BAJA = 48;       // tiempo que tiene que faltar de la lista para darlo por ido
const MINIMO_LISTA = 400;                     // con menos jugadores la lista está incompleta
const CAIDA_MAXIMA = 0.93;                    // ni si encoge de golpe respecto a la última buena

// Fichajes de invierno que ya estaban en la lista cuando se empezó a llevar el registro.
export const ALTAS_INICIALES = { ids: ["12944", "5528454", "5528457"], desde: Date.UTC(2026, 11, 28) };

// ¿Sirve la lista para decidir quién falta? Solo si es de Mister (no el respaldo) y está entera.
export function listaFiable(jugadores, fuente, registro) {
  const n = jugadores?.length || 0;
  return fuente === "mister" && n >= Math.max(MINIMO_LISTA, (registro?.tamano || 0) * CAIDA_MAXIMA);
}

// Apunta los jugadores que no se conocían como altas. Devuelve el registro nuevo, o el mismo si no cambia nada.
export function conAltas(registro, jugadores, ahora) {
  const ids = jugadores.map(p => String(p.id));
  if (!registro?.conocidos) {
    const altas = Object.fromEntries(ALTAS_INICIALES.ids.filter(id => ids.includes(id)).map(id => [id, ALTAS_INICIALES.desde]));
    return { conocidos: ids, altas, faltan: {}, tamano: ids.length };
  }
  const ya = new Set(registro.conocidos);
  const nuevos = ids.filter(id => !ya.has(id));
  if (!nuevos.length && registro.tamano === ids.length) return registro;
  return { ...registro, tamano: ids.length, conocidos: [...registro.conocidos, ...nuevos],
    altas: { ...registro.altas, ...Object.fromEntries(nuevos.map(id => [id, ahora])) } };
}

// Ids de los que llegaron hace poco.
export const recienLlegados = (registro, ahora) =>
  new Set(Object.entries(registro?.altas || {}).filter(([, desde]) => ahora - desde < DIAS_NUEVO * 864e5).map(([id]) => id));

// De los ids que alguien tiene (o están en el mercado): desde cuándo falta cada uno (fecha de la lista) y cuáles
// llevan ya lo bastante para darlos por idos. El que vuelve a la lista se borra de «faltan».
export function revisarBajas(faltanAntes, ids, enLista, fechaLista) {
  const faltan = {}, idos = [];
  for (const id of new Set(ids.map(String))) {
    if (enLista(id)) continue;
    faltan[id] = faltanAntes?.[id] || fechaLista;
    if (fechaLista - faltan[id] >= HORAS_CONFIRMAR_BAJA * 36e5) idos.push(id);
  }
  return { faltan, idos };
}
