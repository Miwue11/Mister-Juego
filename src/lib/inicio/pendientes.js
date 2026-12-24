// Lo que te toca hacer, para la tira «Pendiente» de Inicio: huecos y lesionados en tu once, ofertas por
// responder, saldo en negativo y pujas abiertas. Función pura: recibe el estado del juego y devuelve la lista.

// Huecos del once guardado: titulares que faltan o que ya no son tuyos (vendidos o cedidos).
function huecosDe(al, mios) {
  const validos = (al?.titulares || []).filter(id => mios.has(String(id)));
  return 11 - validos.length;
}

// Titulares del once guardado que están lesionados.
const lesionadosDe = (al, porId) => (al?.titulares || []).filter(id => porId[id]?.les).length;

// Plural sencillo: «1 oferta», «2 ofertas».
const de = (n, uno, varios) => `${n} ${n === 1 ? uno : varios}`;

// Lista de { clave, texto, tab, params, aviso } en el orden en que conviene atenderlos.
export function pendientesDe(j) {
  if (!j.miEquipo) return [];
  const enJuego = j.jornadaJuego?.alineaciones && !j.jornadaJuego.cerrada;
  const mios = new Set(j.plantillaDe(j.me).filter(p => !p.cedidoA).map(p => String(p.id)));
  const al = j.miEquipo.alineacion;
  const huecos = enJuego ? 0 : huecosDe(al, mios);
  const lesionados = enJuego ? 0 : lesionadosDe(al, j.porId);
  // Las cesiones se responden en Mi equipo; las ofertas de la liga y de miembros, juntas en la hoja del Mercado.
  const cesiones = (j.cesiones || []).filter(c => c.estado === "pendiente" && c.a === j.me).length;
  const ofertas = (j.ofertasRecibidas || 0) - cesiones;
  const pujas = j.misPujas?.length || 0;
  return [
    j.miEquipo.saldo < 0 && { clave: "saldo", texto: "En negativo", tab: "equipo", aviso: true },
    huecos > 0 && { clave: "huecos", texto: de(huecos, "hueco en tu once", "huecos en tu once"), tab: "equipo", aviso: true },
    lesionados > 0 && { clave: "lesion", texto: de(lesionados, "lesionado de titular", "lesionados de titular"), tab: "equipo", aviso: true },
    ofertas > 0 && { clave: "ofertas", texto: de(ofertas, "oferta", "ofertas"), tab: "mercado", params: { ofertas: true } },
    cesiones > 0 && { clave: "cesiones", texto: de(cesiones, "cesión", "cesiones"), tab: "equipo" },
    pujas > 0 && { clave: "pujas", texto: de(pujas, "puja", "pujas"), tab: "mercado" }
  ].filter(Boolean);
}
