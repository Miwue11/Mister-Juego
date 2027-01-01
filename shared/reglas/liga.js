// Liga: colores de los miembros, opciones y sus límites, plantilla inicial y formaciones.

// Colores bien distintos para los miembros de cada liga (por orden de llegada).
export const COLORES = ["#e03131", "#1f8ef0", "#2fa84f", "#f2c230", "#ffffff", "#9b5de5", "#ff8c1a", "#00b8a9", "#f15bb5", "#8d6e63", "#4361ee", "#a7c957"];
// Código de liga: 6 caracteres sin los que se confunden (0/O, 1/I/L).
export const ALFABETO = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";
export const nuevoCodigo = () => {
  const a = new Uint32Array(6);
  globalThis.crypto.getRandomValues(a);
  return Array.from(a, n => ALFABETO[n % ALFABETO.length]).join("");
};
export const limpiarNombre = n => String(n || "").replace(/[\/.#$\[\]]/g, "").replace(/\s+/g, " ").trim().slice(0, 18);
// Dos nombres son el mismo si solo cambian las mayúsculas o las tildes (la ñ sí distingue).
const claveNombre = n => limpiarNombre(n).normalize("NFD").replace(/[\u0300\u0301\u0308]/g, "").normalize("NFC").toLocaleLowerCase("es");
// El nombre tal y como está en la liga, o null si no hay nadie así. Si ya hay dos parecidos, manda el exacto.
export function nombreEnLiga(miembros, nombre) {
  const n = limpiarNombre(nombre);
  const nombres = Object.keys(miembros || {});
  if (nombres.includes(n)) return n;
  return (n && nombres.find(m => claveNombre(m) === claveNombre(n))) || null;
}
export const POS = { 1: "PT", 2: "DF", 3: "MC", 4: "DL" };
// Nombre del puesto en singular y plural, para títulos y frases.
export const PUESTO = { 1: ["portero", "porteros"], 2: ["defensa", "defensas"], 3: ["centrocampista", "centrocampistas"], 4: ["delantero", "delanteros"] };

// Opciones de la liga. Se guardan en juego/config y se cambian por votación.
export const CONFIG_INICIAL = {
  saldoInicial: 50e6,
  capitan: true,             // el capitán puntúa doble
  suplentes: true,           // el banquillo entra solo si un titular no juega
  onceAuto: true,            // si te dejas huecos, el árbitro los rellena con tu plantilla al empezar la jornada
  capitanAuto: true,         // si no eliges capitán, se pone el titular con mejor media
  puntuacion: { grupos: [{ peso: 50, fuentes: { marca: 34, as: 33, md: 33 } }, { peso: 50, fuentes: { sofascore: 100 } }] }, // fórmula de puntos (ver «Sistema de puntuación»)
  salarios: false,           // al cerrar la jornada se descuenta un % del valor de la plantilla
  salarioPct: 3,
  ofertaMaquina: "mister",   // al poner un jugador en venta, la liga ofrece: "valor" (su valor) o "mister" (±5 %)
  ventaInmediata: true,      // vender a la máquina al instante
  ventaPct: 80,
  maxPlantilla: 24,
  tamMercado: 16,          // entran la mitad cada día y cada uno dura 48 h
  blindajeHoras: 24,
  pujaExtraPct: 25,          // puja máxima = saldo + 25 % del valor de la plantilla (como Mister)
  cierreHora: 17,            // cierre del mercado (hora de Madrid)
  votoHoras: 24,
  clausulaPct: 150,          // cláusula = 150 % del valor (×1,5)
  premio1: 7e6,              // premio al 1º de la jornada
  premioPaso: 0.5e6,         // cada puesto cobra esto menos que el anterior…
  premioMin: 2e6,            // …hasta este mínimo
  premioIdeal: 1e6,          // por cada titular tuyo en el once ideal
  negativoCero: true,        // en negativo 1 h antes del primer partido → 0 puntos y sin premio
  comodines: 1,              // cambios con la jornada en marcha por temporada
  clausulasEnJornada: false, // true: sin cierre de 24 h antes de cada jornada
  ofertaHoras: 72            // las ofertas entre jugadores caducan
};

// Opciones que se pueden cambiar por votación, con su tipo.
export const OPCIONES = {
  capitan: { label: "Capitán (puntúa doble)", tipo: "bool" },
  suplentes: { label: "Suplentes automáticos (banquillo)", tipo: "bool" },
  onceAuto: { label: "Rellenar huecos del once automáticamente", tipo: "bool" },
  capitanAuto: { label: "Capitán automático si no eliges", tipo: "bool" },
  salarios: { label: "Salarios por jornada", tipo: "bool" },
  salarioPct: { label: "% de salario", tipo: "num", min: 1, max: 10 },
  ofertaMaquina: { label: "Oferta de la liga al vender", tipo: "sel", valores: { valor: "Su valor exacto", mister: "Estilo Mister (±5 %)" } },
  ventaInmediata: { label: "Venta inmediata a la máquina", tipo: "bool" },
  ventaPct: { label: "% de la venta inmediata", tipo: "num", min: 50, max: 100 },
  maxPlantilla: { label: "Máximo de jugadores", tipo: "num", min: 15, max: 30 },
  tamMercado: { label: "Jugadores en el mercado", tipo: "num", min: 6, max: 40 },
  blindajeHoras: { label: "Horas de blindaje", tipo: "num", min: 0, max: 168 },
  pujaExtraPct: { label: "% extra para pujar sobre el saldo", tipo: "num", min: 0, max: 100 },
  saldoInicial: { label: "Saldo inicial (M)", tipo: "millones", min: 10e6, max: 300e6, paso: 1e6 },
  cierreHora: { label: "Hora de cierre del mercado", tipo: "num", min: 0, max: 23 },
  clausulaPct: { label: "Cláusula (% del valor)", tipo: "num", min: 110, max: 300 },
  premio1: { label: "Premio al 1º (M)", tipo: "millones", min: 0, max: 20e6, paso: 0.5e6 },
  premioPaso: { label: "Cada puesto cobra menos (M)", tipo: "millones", min: 0, max: 5e6, paso: 0.5e6 },
  premioMin: { label: "Premio mínimo (M)", tipo: "millones", min: 0, max: 20e6, paso: 0.5e6 },
  premioIdeal: { label: "Por titular en el once ideal (M)", tipo: "millones", min: 0, max: 5e6, paso: 0.5e6 },
  negativoCero: { label: "En negativo antes de la jornada, 0 puntos y sin premio", tipo: "bool" },
  comodines: { label: "Comodines por temporada", tipo: "num", min: 0, max: 5 },
  clausulasEnJornada: { label: "Clausular también las 24 h antes de cada jornada", tipo: "bool" },
  ofertaHoras: { label: "Las ofertas caducan a las (horas)", tipo: "num", min: 12, max: 168 }
};

// Valor permitido para una opción de la liga (votaciones y ajustes): si no encaja, null.
export function opcionValida(clave, valor) {
  const o = Object.hasOwn(OPCIONES, clave) ? OPCIONES[clave] : null; // «__proto__» o «constructor» no son opciones
  if (!o) return null;
  if (o.tipo === "bool") return typeof valor === "boolean" ? valor : null;
  if (o.tipo === "sel") return Object.hasOwn(o.valores, valor) ? valor : null;
  const n = +valor;
  if (o.tipo === "millones") return Number.isFinite(n) ? Math.max(o.min, Math.min(o.max, Math.round(n / o.paso) * o.paso)) : null;
  return Number.isFinite(n) ? Math.max(o.min, Math.min(o.max, Math.round(n))) : null;
}

// Plantilla inicial y formaciones, como en Mister.
export const PLANTILLA_INICIAL = { 1: 2, 2: 4, 3: 6, 4: 3 };
export const FORMACIONES = ["3-4-3", "3-5-2", "4-3-3", "4-4-2", "4-5-1", "5-2-3", "5-3-2", "5-4-1"];
export const MAX_BANQUILLO = 5;
export const HUECO_VACIO = -4;

// Premios de jornada: por puesto + 1 M por cada titular en el once ideal de la jornada (calculado con la puntuación de la liga, shared/reglas/onceIdeal.js).
export const PREMIO_PUESTO = [7e6, 6.5e6, 6e6, 5.5e6, 5e6];
export const PREMIO_IDEAL = 1e6;

export const cfg = c => ({ ...CONFIG_INICIAL, ...(c || {}) });
