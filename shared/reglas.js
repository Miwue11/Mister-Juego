// Reglas del juego. Funciones puras: las usan la app y el árbitro (sync/arbitro.mjs) por igual.

// Nombres de la app de cláusulas: si un miembro se llama igual, recibe los avisos en los móviles que activó allí.
export const MIEMBROS = ["Miguel", "Agustin", "Jaime", "Carlos", "David"];
export const MAX_MIEMBROS = 12;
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
export const POS = { 1: "PT", 2: "DF", 3: "MC", 4: "DL" };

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
  horasEnMercado: 48,
  votoHoras: 24,
  votosParaAprobar: 3,
  clausulaPct: 150,          // cláusula = 150 % del valor (×1,5)
  subidaPct: 20,             // cada subida de cláusula suma un 20 % de la cláusula base
  premio1: 7e6,              // premio al 1º de la jornada
  premioPaso: 0.5e6,         // cada puesto cobra esto menos que el anterior…
  premioMin: 2e6,            // …hasta este mínimo
  premioIdeal: 1e6,          // por cada titular tuyo en el once ideal
  negativoCero: true,        // en negativo 1 h antes del primer partido → 0 puntos
  comodines: 1,              // cambios con la jornada en marcha por temporada
  clausulasEnJornada: false, // ¿se puede clausular con la jornada en juego?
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
  subidaPct: { label: "Cada subida de cláusula (+%)", tipo: "num", min: 5, max: 50 },
  premio1: { label: "Premio al 1º (M)", tipo: "millones", min: 0, max: 20e6, paso: 0.5e6 },
  premioPaso: { label: "Cada puesto cobra menos (M)", tipo: "millones", min: 0, max: 5e6, paso: 0.5e6 },
  premioMin: { label: "Premio mínimo (M)", tipo: "millones", min: 0, max: 20e6, paso: 0.5e6 },
  premioIdeal: { label: "Por titular en el once ideal (M)", tipo: "millones", min: 0, max: 5e6, paso: 0.5e6 },
  negativoCero: { label: "En negativo antes de la jornada, 0 puntos", tipo: "bool" },
  comodines: { label: "Comodines por temporada", tipo: "num", min: 0, max: 5 },
  clausulasEnJornada: { label: "Clausular con la jornada en juego", tipo: "bool" },
  ofertaHoras: { label: "Las ofertas caducan a las (horas)", tipo: "num", min: 12, max: 168 }
};

// Valor permitido para una opción de la liga (votaciones y ajustes): si no encaja, null.
export function opcionValida(clave, valor) {
  const o = OPCIONES[clave];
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

// Premios de jornada: por puesto + 1 M por cada titular en el once ideal de Mister.
export const PREMIO_PUESTO = [7e6, 6.5e6, 6e6, 5.5e6, 5e6];
export const PREMIO_IDEAL = 1e6;

export const cfg = c => ({ ...CONFIG_INICIAL, ...(c || {}) });

// ---------- Valor (mixto): el de Mister ± un ajuste de nuestra liga, como mucho ±20 %. ----------
export const AJUSTE_MAX = 0.2;
export const valorJuego = (valorMister, ajuste = 0) =>
  Math.max(100000, Math.round(((+valorMister || 0) * (1 + Math.max(-AJUSTE_MAX, Math.min(AJUSTE_MAX, +ajuste || 0)))) / 1e4) * 1e4);

// Tras una venta: si se paga mucho más que el valor, el jugador sube (un cuarto de la prima, con tope).
export const nuevoAjuste = (ajuste, pagado, valor) => {
  const prima = valor > 0 ? pagado / valor - 1 : 0;
  return Math.max(-AJUSTE_MAX, Math.min(AJUSTE_MAX, (+ajuste || 0) + prima / 4));
};

// ---------- Cláusulas: cada subida añade un 20 % de la base y cuesta el doble que la anterior. ----------
export const SUBIDA_PCT = 0.2;
export const COSTE_PRIMERA = 0.05;
// Cláusula: un % del valor (150 % = ×1,5) y cada subida suma un % de la cláusula base. Las mismas
// cuentas (en el mismo orden) las hacen las reglas de la base de datos para comprobar los precios.
export const clausulaBaseDe = (compra, valor, c) => Math.round(Math.max(+compra || 0, +valor || 0) * cfg(c).clausulaPct / 100);
export const clausulaDe = (f, valor, c) =>
  Math.max(+f.clausulaBase || 0, Math.round((+valor || 0) * cfg(c).clausulaPct / 100)) + (+f.subidas || 0) * Math.round((+f.clausulaBase || 0) * cfg(c).subidaPct / 100);
export const costeSubida = (base, n) => Math.round(COSTE_PRIMERA * base * 2 ** n);
// Bajar un escalón devuelve la mitad de lo que costó ese escalón.
export const devolucionBajada = (base, n) => Math.round(costeSubida(base, n - 1) / 2);

// ---------- Mercado ----------
// Oferta de la liga por un jugador que pones en venta: su valor, o al estilo Mister entre −5 % y +5 %.
export function ofertaMaquinaDe(valor, modo = "mister", r = Math.random()) {
  if (modo === "valor") return Math.round(valor);
  return Math.max(100000, Math.round((valor * (0.95 + 0.1 * r)) / 100) * 100);
}

export const pujaMaxima = (saldo, valorPlantilla, c) => Math.floor((+saldo || 0) + (cfg(c).pujaExtraPct / 100) * (+valorPlantilla || 0));

function madrid(ts) {
  const parts = Object.fromEntries(new Intl.DateTimeFormat("en-GB", {
    timeZone: "Europe/Madrid", year: "numeric", month: "2-digit", day: "2-digit",
    hour: "2-digit", minute: "2-digit", second: "2-digit", hourCycle: "h23"
  }).formatToParts(new Date(ts)).map(p => [p.type, p.value]));
  const asUtc = Date.UTC(+parts.year, +parts.month - 1, +parts.day, +parts.hour, +parts.minute, +parts.second);
  return { y: +parts.year, m: +parts.month, d: +parts.day, offset: asUtc - Math.floor(ts / 1000) * 1000 };
}

// Próximo cierre del mercado (17:00 en Madrid) después de ts.
export function proximoCierre(ts = Date.now(), hora = 17) {
  for (let add = 0; add < 3; add++) {
    const p = madrid(ts + add * 864e5);
    let t = Date.UTC(p.y, p.m - 1, p.d, hora, 0, 0) - p.offset;
    const real = madrid(t);
    t = Date.UTC(p.y, p.m - 1, p.d, hora, 0, 0) - real.offset;
    if (t > ts) return t;
  }
  return ts + 864e5;
}

// La liga hace sus ofertas por los jugadores en venta dos veces al día, como Mister: a las 5:00 y a las 17:00.
export const HORAS_OFERTA = [5, 17];
export const proximaTandaOfertas = (ts = Date.now()) => Math.min(...HORAS_OFERTA.map(h => proximoCierre(ts, h)));
export const ultimaTandaOfertas = (ts = Date.now()) => Math.max(...HORAS_OFERTA.map(h => proximoCierre(ts - 864e5, h)).filter(t => t <= ts));

// ---------- Sistema de puntuación ----------
// Cada liga monta su fórmula con grupos, como en una operación: cada grupo vale un % del total y, dentro,
// cada fuente vale un % del grupo. Ej.: 50 % × (Marca, AS y MD a partes iguales) + 50 % × SofaScore.
// Marca, AS, MD y SofaScore salen de FutbolFantasy (notas/j{n}), ya pasados a puntos fantasy. Los puntos
// de Mister solo se usan de reserva (en directo y mientras no haya ninguna nota del jugador).
export const FUENTES = { marca: "Cronistas Marca", as: "Cronistas AS", md: "Cronistas Mundo Deportivo", sofascore: "SofaScore" };
export const CORTO = { marca: "Marca", as: "AS", md: "MD", sofascore: "SofaScore" };
const CRONISTAS = { marca: 34, as: 33, md: 33 };
const POR_DEFECTO = { grupos: [{ peso: 50, fuentes: CRONISTAS }, { peso: 50, fuentes: { sofascore: 100 } }] };
export const PRESETS_PUNTUACION = [
  ["Cronistas 50 % + SofaScore 50 %", POR_DEFECTO],
  ["Los 4 a partes iguales", { grupos: ["marca", "as", "md", "sofascore"].map(k => ({ peso: 25, fuentes: { [k]: 100 } })) }],
  ["Solo cronistas", { grupos: [{ peso: 100, fuentes: CRONISTAS }] }],
  ["Cronistas 75 % + SofaScore 25 %", { grupos: [{ peso: 75, fuentes: CRONISTAS }, { peso: 25, fuentes: { sofascore: 100 } }] }],
  ["Solo SofaScore", { grupos: [{ peso: 100, fuentes: { sofascore: 100 } }] }]
];

// Normaliza lo guardado: { grupos: [{ peso, fuentes: { clave: % } }] }. Lo antiguo (pesos sueltos) pasa a un grupo por fuente.
export function pesosDe(c) {
  const p = c?.puntuacion;
  let grupos = Array.isArray(p?.grupos) ? p.grupos : null;
  if (!grupos && p) grupos = Object.keys(FUENTES).filter(k => +p[k] > 0).map(k => ({ peso: +p[k], fuentes: { [k]: 100 } }));
  grupos = (grupos || []).map(g => ({ peso: +g.peso || 0, fuentes: Object.fromEntries(Object.keys(FUENTES).filter(k => +(g.fuentes || {})[k] > 0).map(k => [k, +g.fuentes[k]])) }))
    .filter(g => g.peso > 0 && Object.keys(g.fuentes).length);
  return grupos.length ? { grupos } : POR_DEFECTO;
}
// Peso de cada fuente sobre el total de la fórmula, en %: { marca: 17, as: 16,5, … }.
export function pesoFuentes(esquema = POR_DEFECTO) {
  const grupos = esquema?.grupos || POR_DEFECTO.grupos;
  const tot = grupos.reduce((a, g) => a + g.peso, 0) || 1;
  const out = {};
  for (const g of grupos) {
    const dentro = Object.values(g.fuentes).reduce((a, b) => a + b, 0) || 1;
    for (const [k, v] of Object.entries(g.fuentes)) out[k] = (out[k] || 0) + Math.round((g.peso / tot) * (v / dentro) * 1000) / 10;
  }
  return out;
}
export const usaNotas = esquema => (esquema?.grupos || []).length > 0;
const pct = v => String(Math.round(v * 10) / 10).replace(".", ",");
export function textoPuntuacion(esquema) {
  return esquema.grupos.map(g => {
    const f = Object.entries(g.fuentes);
    const dentro = f.length === 1 ? CORTO[f[0][0]] : `(${f.map(([k, v]) => `${CORTO[k]} ${pct(v)} %`).join(" + ")})`;
    return esquema.grupos.length === 1 ? dentro : `${pct(g.peso)} % × ${dentro}`;
  }).join(" + ");
}

// Cambia los puntos de cada jugador por la fórmula de la liga y los redondea a entero, como Mister (7,5 → 8). Si a un grupo le falta alguna nota se reparte
// entre las que haya; si falta un grupo entero, entre los demás grupos. Sin ninguna nota (los cronistas publican
// horas después) se queda con los de Mister y lo marca como provisional.
export function aplicarMezcla(map, notas = {}, esquema = POR_DEFECTO) {
  const grupos = esquema?.grupos || POR_DEFECTO.grupos;
  const out = {};
  for (const [id, d] of Object.entries(map)) {
    if (!d.jugado) { out[id] = d; continue; }
    // En directo los cronistas aún no han puntuado, pero SofaScore sí (nota en vivo → puntos con la tabla de
    // Mister): vale como su fuente mientras FutbolFantasy no publique la suya.
    const enVivo = d.sofa != null && !Number.isFinite(+notas[id]?.sofascore);
    const n = enVivo ? { ...(notas[id] || {}), sofascore: d.sofa } : (notas[id] || {});
    let total = 0, pesoTotal = 0, completo = !enVivo;
    const fuentes = {};
    for (const g of grupos) {
      let s = 0, w = 0;
      for (const [k, v] of Object.entries(g.fuentes)) {
        const x = n[k];
        if (x == null || !Number.isFinite(+x)) { completo = false; continue; }
        s += v * x; w += v; fuentes[k] = +x;
      }
      if (!w) continue;
      total += g.peso * (s / w); pesoTotal += g.peso;
    }
    out[id] = pesoTotal ? { ...d, pts: Math.round(total / pesoTotal), mister: d.pts, fuentes, provisional: !completo }
      : { ...d, provisional: true, mister: d.pts, fuentes: {} };
  }
  return out;
}

// ---------- Plantilla y alineación ----------
// Once de seguridad: rellena los huecos de la formación con los mejores (por media) de la plantilla
// que no estén lesionados; si no hay sanos, con cualquiera. Devuelve la alineación y los que ha puesto.
export function completarOnce(al, plantilla, info, { capitanAuto = false, conCapitan = true } = {}) {
  const need = parseFormacion(al.formacion);
  const titulares = [...(al.titulares || [])];
  const banquillo = [...(al.banquillo || [])];
  const puestos = [];
  const media = id => +info[id]?.avg || 0;
  for (const pos of [1, 2, 3, 4]) {
    let faltan = need[pos] - titulares.filter(id => info[id]?.pos === pos).length;
    if (faltan <= 0) continue;
    const libres = plantilla.filter(id => info[id]?.pos === pos && !titulares.includes(id))
      .sort((a, b) => (!!info[a]?.les - !!info[b]?.les) || media(b) - media(a));
    for (const id of libres) { if (faltan-- <= 0) break; titulares.push(id); puestos.push(id); }
  }
  let capitan = titulares.includes(al.capitan) ? al.capitan : null;
  let capitanPuesto = false;
  if (conCapitan && capitanAuto && !capitan && titulares.length) {
    capitan = [...titulares].sort((a, b) => (!!info[a]?.les - !!info[b]?.les) || media(b) - media(a))[0];
    capitanPuesto = true;
  }
  return { al: { ...al, titulares, banquillo: banquillo.filter(id => !titulares.includes(id)), capitan }, puestos, capitanPuesto };
}

export const parseFormacion = f => {
  const [df, mc, dl] = String(f || "4-4-2").split("-").map(Number);
  return { 1: 1, 2: df, 3: mc, 4: dl };
};

// Comprueba una alineación: titulares por puesto según la formación (los huecos vacíos se permiten, puntúan −4).
export function validarAlineacion(al, plantilla) {
  const porId = Object.fromEntries(plantilla.map(p => [p.id, p]));
  const need = parseFormacion(al.formacion);
  const cuenta = { 1: 0, 2: 0, 3: 0, 4: 0 };
  for (const id of al.titulares || []) {
    const p = porId[id];
    if (!p) return "Hay un titular que no es tuyo";
    if ((al.titulares || []).indexOf(id) !== (al.titulares || []).lastIndexOf(id)) return "Hay un jugador repetido";
    cuenta[p.pos]++;
    if (cuenta[p.pos] > need[p.pos]) return `Sobran ${POS[p.pos]} para un ${al.formacion}`;
  }
  if ((al.banquillo || []).some(id => !porId[id])) return "Hay un suplente que no es tuyo";
  if ((al.banquillo || []).length > MAX_BANQUILLO) return `Máximo ${MAX_BANQUILLO} en el banquillo`;
  if ((al.banquillo || []).some(id => (al.titulares || []).includes(id))) return "Un jugador no puede ser titular y suplente";
  if (al.capitan && !(al.titulares || []).includes(al.capitan)) return "El capitán tiene que ser titular";
  return null;
}

// Plantilla aleatoria del principio: 15 jugadores libres baratos (2 PT, 4 DF, 6 MC, 3 DL) que no pasen
// del 70 % del saldo inicial, con un once 4-4-2 de los de mejor media. La sortea el árbitro, no el móvil.
// Plantilla aleatoria: 15 jugadores (2 PT, 4 DF, 6 MC, 3 DL) pagados con el saldo inicial.
// Porteros: un titular al azar entre los que valen más de 1 M y menos de 10 M, y un suplente
// de los más baratos (los de 160.000). Si ya no quedan de esos, el más parecido que esté libre.
export const PORTERO_TITULAR = [1e6, 1e7];
export const PORTERO_SUPLENTE_MAX = 2e5;
export function plantillaAleatoria(pool, ocupados, valorDe, saldoInicial, azar = Math.random) {
  const barajar = a => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(azar() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const libre = p => !ocupados.has(String(p.id));
  const v = p => p.v || 0;
  const total = js => js.reduce((a, p) => a + valorDe(p.id), 0);
  const porteros = pool.filter(p => +p.pos === 1 && libre(p));

  const elegirPorteros = () => {
    const [min, max] = PORTERO_TITULAR;
    const titular = barajar(porteros.filter(p => v(p) > min && v(p) < max))[0]
      || porteros.filter(p => v(p) > min).sort((a, b) => v(a) - v(b))[0]
      || [...porteros].sort((a, b) => v(b) - v(a))[0];
    if (!titular) return null;
    const resto = porteros.filter(p => p.id !== titular.id);
    const suplente = barajar(resto.filter(p => v(p) <= PORTERO_SUPLENTE_MAX))[0] || [...resto].sort((a, b) => v(a) - v(b))[0];
    return suplente ? { titular, suplente } : null;
  };

  // El resto: primero baratos (0,3–4 M) por un 70 % del saldo como mucho; si en la liga ya no quedan
  // suficientes libres de algún puesto, se abre el rango y el tope hasta encontrar los 13.
  const rangos = [[3e5, 4e6, 0.7], [1e5, 6e6, 0.8], [0, 1e7, 0.9], [0, Infinity, 1]];
  let elegidos = [], pts = null;
  buscar: for (const [min, max, tope] of rangos) {
    for (let intento = 0; intento < 20; intento++) {
      const pt = elegirPorteros();
      if (!pt) return null;
      const prueba = [pt.titular, pt.suplente];
      for (const [pos, n] of Object.entries(PLANTILLA_INICIAL)) {
        if (+pos === 1) continue;
        prueba.push(...barajar(pool.filter(p => +p.pos === +pos && libre(p) && v(p) >= min && v(p) <= max)).slice(0, n));
      }
      if (prueba.length !== 15) continue;
      if (!elegidos.length || total(prueba) < total(elegidos)) { elegidos = prueba; pts = pt; }
      if (total(prueba) <= saldoInicial * tope) { elegidos = prueba; pts = pt; break buscar; }
    }
  }
  if (elegidos.length !== 15 || total(elegidos) > saldoInicial) return null;
  const suma = total(elegidos);
  const by = pos => elegidos.filter(p => +p.pos === pos).sort((a, b) => (b.avg || 0) - (a.avg || 0));
  const need = { 2: 4, 3: 4, 4: 2 };
  const titulares = [pts.titular.id];
  for (const pos of [2, 3, 4]) titulares.push(...by(pos).slice(0, need[pos]).map(p => p.id));
  const banquillo = [pts.suplente.id, ...elegidos.filter(p => +p.pos !== 1 && !titulares.includes(p.id)).map(p => p.id)].slice(0, 5);
  return { elegidos, total: suma, alineacion: { formacion: "4-4-2", titulares, banquillo, capitan: titulares[titulares.length - 1] || null } };
}

// Deja una alineación en algo válido pase lo que pase: formación conocida, sin repetidos,
// solo jugadores propios, como mucho los que pide cada puesto y capitán titular.
// La usa el árbitro, así que vale aunque alguien escriba a mano en la base de datos.
export function sanearAlineacion(al, propios, posDe) {
  const mios = new Set(propios);
  const formacion = FORMACIONES.includes(al?.formacion) ? al.formacion : "4-4-2";
  const need = parseFormacion(formacion);
  const cuenta = { 1: 0, 2: 0, 3: 0, 4: 0 };
  const vistos = new Set();
  const titulares = [];
  for (const id of Array.isArray(al?.titulares) ? al.titulares : []) {
    const pos = posDe(id);
    if (!mios.has(id) || vistos.has(id) || !need[pos] || cuenta[pos] >= need[pos]) continue;
    vistos.add(id); cuenta[pos]++; titulares.push(id);
  }
  const banquillo = [];
  for (const id of Array.isArray(al?.banquillo) ? al.banquillo : []) {
    if (!mios.has(id) || vistos.has(id) || banquillo.length >= MAX_BANQUILLO) continue;
    vistos.add(id); banquillo.push(id);
  }
  return { ...al, formacion, titulares, banquillo, capitan: titulares.includes(al?.capitan) ? al.capitan : null };
}

// Alineación de la jornada que cuenta: la fijada al empezar, o esa misma con el único cambio
// del comodín (un titular por otro de su puesto, de su plantilla). Cualquier otra cosa se ignora.
export function alineacionValida(al, fija) {
  if (!fija) return al;
  if (!al || JSON.stringify(al.titulares) === JSON.stringify(fija.titulares)) return fija;
  const sale = fija.titulares.filter(x => !al.titulares.includes(x));
  const entra = (al.titulares || []).filter(x => !fija.titulares.includes(x));
  const ok = sale.length === 1 && entra.length === 1 && al.titulares.length === fija.titulares.length
    && fija.plantilla.includes(entra[0]) && fija.posiciones[sale[0]] === fija.posiciones[entra[0]];
  return ok ? { ...fija, titulares: fija.titulares.map(x => (x === sale[0] ? entra[0] : x)), banquillo: fija.banquillo.filter(x => x !== entra[0]),
    capitan: fija.capitan === sale[0] ? null : fija.capitan } : fija;
}

// Puntos de una alineación en una jornada.
// pts: { id: { pts, jugado, acabado } } con los datos de Mister de esa jornada.
// Un titular que no juega lo cambia el primer suplente de su puesto que sí haya jugado.
export function puntuar(al, pts, { capitan = true, suplentes = true, formacion, estados } = {}) {
  const need = parseFormacion(formacion || al?.formacion);
  const huecos = Object.values(need).reduce((a, b) => a + b, 0) - (al?.titulares || []).length;
  const usados = new Set();
  const detalle = [];
  let total = huecos * HUECO_VACIO;
  const banquillo = (al?.banquillo || []).map(id => ({ id, pos: al.posiciones?.[id] }));
  for (const id of al?.titulares || []) {
    // Si Mister no lo lista (no convocado), vale el estado del partido de su equipo.
    const eq = al.equipos?.[id], e = estados?.[eq];
    const d = pts[id] || (e ? { pts: 0, jugado: false, acabado: e.acabado, empezado: e.empezado } : undefined);
    let quien = id, p = d?.jugado ? +d.pts || 0 : 0;
    if (suplentes && d && !d.jugado && d.acabado) {
      const sup = banquillo.find(b => !usados.has(b.id) && b.pos === al.posiciones?.[id] && pts[b.id]?.jugado);
      if (sup) { usados.add(sup.id); quien = sup.id; p = +pts[sup.id].pts || 0; }
    }
    const cap = capitan && al.capitan === id && quien === id && d?.jugado;
    if (cap) p *= 2;
    detalle.push({ id, quien, pts: p, cap: !!cap });
    total += p;
  }
  return { total, detalle, huecos };
}

// Premios por puesto (los empates a puntos los rompe el valor de la plantilla) + once ideal.
export function premiosJornada(puntos, enIdeal = {}, valorPlantilla = {}, c) {
  const k = cfg(c);
  const orden = Object.keys(puntos).sort((a, b) => puntos[b] - puntos[a] || (valorPlantilla[b] || 0) - (valorPlantilla[a] || 0));
  const out = {};
  orden.forEach((m, i) => {
    const base = Math.max(k.premioMin, k.premio1 - i * k.premioPaso);
    const ideal = (enIdeal[m] || 0) * k.premioIdeal;
    out[m] = { puesto: i + 1, base, ideal, idealN: enIdeal[m] || 0, total: base + ideal, pts: puntos[m] };
  });
  return out;
}

// Mapa de puntos de una jornada a partir de los partidos que guarda la app de cláusulas (jornadas/{n}).
export function mapaPuntos(partidos = []) {
  const map = {};
  for (const m of partidos) {
    const acabado = m.estado === "played";
    for (const lista of Object.values(m.jugadores || {}))
      for (const p of lista || []) map[p.id] = { pts: p.pts ?? 0, jugado: !!p.jugado || !!p.vivo, acabado, empezado: m.estado !== "fixture", pos: p.pos,
        eq: p.equipo, vivo: !!p.vivo && !acabado, nota: p.nota ?? null, sofa: p.fuente === "sofascore" && !acabado ? p.pts : null };
  }
  return map;
}

// Estado del partido de cada equipo de LaLiga en la jornada: { idEquipo: { empezado, acabado } }.
export function estadoEquipos(partidos = []) {
  const out = {};
  for (const m of partidos) for (const eq of [m.local, m.visitante]) if (eq != null)
    out[eq] = { empezado: m.estado !== "fixture", acabado: m.estado === "played" };
  return out;
}

// ¿Ya ha empezado el partido de este jugador? (aunque Mister no lo liste)
export const yaEmpezado = (id, pts, estados, eq) => !!(pts[id]?.empezado || estados?.[eq]?.empezado);

// Partidos adelantados y aplazados: los que se juegan a más de 5 días del grueso de la jornada (o sin fecha).
// Cuentan en su jornada (puntúan en ella), pero no marcan su inicio ni la tienen «en juego» semanas:
// el once se fija cuando empieza el bloque principal, ya con los puntos de los adelantados conocidos.
const FUERA = 5 * 864e5;
export function bloqueJornada(partidos = []) {
  const ts = partidos.map(p => p.ts).filter(t => t > 0).sort((a, b) => a - b);
  if (!ts.length) return { principal: partidos, adelantados: [], aplazados: [] };
  const med = ts[Math.floor((ts.length - 1) / 2)];
  const principal = [], adelantados = [], aplazados = [];
  for (const p of partidos) {
    if (!(p.ts > 0) || p.ts > med + FUERA) aplazados.push(p);
    else if (p.ts < med - FUERA) adelantados.push(p);
    else principal.push(p);
  }
  return { principal, adelantados, aplazados };
}
// Jornadas con partidos adelantados que empiezan pronto (o ya han empezado) antes de que les toque:
// la jornada arranca con su primer adelantado y el once de ese momento queda fijo para toda ella.
// Devuelve [{ numero, partidos, inicio }] hasta que empieza su bloque principal (entonces ya es la actual).
export function jornadasAdelantadas(cal = {}, actual = 0, ahora = Date.now(), antes = 4 * 864e5) {
  const out = [];
  for (const [k, c] of Object.entries(cal || {})) {
    const n = +k;
    if (!(n > actual)) continue;
    const ps = c?.partidos || [];
    const { adelantados, principal } = bloqueJornada(ps);
    if (!adelantados.length) continue;
    const inicio = Math.min(...adelantados.map(p => p.ts));
    const inicioP = Math.min(...principal.map(p => p.ts).filter(t => t > 0));
    if (inicio <= ahora + antes && !(inicioP <= ahora)) out.push({ numero: n, partidos: ps, inicio });
  }
  return out.sort((a, b) => a.numero - b.numero);
}
// Jornadas «vivas» además de la que Mister da como actual: las que empiezan en los próximos días (también
// por partidos adelantados) o se están jugando o acaban de terminar. Mister puede dar como actual una
// jornada futura (p. ej. la de los adelantados) mientras se juega otra: el juego atiende a todas.
export function jornadasVivas(cal = {}, actual = 0, ahora = Date.now(), antes = 4 * 864e5, despues = 2 * 864e5) {
  const out = [];
  for (const [k, c] of Object.entries(cal || {})) {
    const n = +k;
    if (!n || n === actual) continue;
    const ps = c?.partidos || [];
    const ts = ps.map(p => p.ts).filter(t => t > 0);
    if (!ts.length) continue;
    const ini = Math.min(...ts), fin = Math.max(...ts);
    const pendientes = ps.some(p => p.estado !== "played");
    if (ini > ahora + antes) continue;
    if (!pendientes && fin < ahora - despues) continue;
    // Un aplazado suelto (todo lo demás jugado hace días) no hace «viva» a la jornada entera.
    const { principal } = bloqueJornada(ps);
    if (principal.length && principal.every(p => p.estado === "played") && Math.max(...principal.map(p => p.ts)) < ahora - despues
      && !ps.some(p => p.ts > ahora - despues && p.ts < ahora + antes)) continue;
    out.push({ numero: n, partidos: ps, inicio: ini, adelantada: bloqueJornada(ps).adelantados.length > 0 && !(Math.min(...principal.map(p => p.ts)) <= ahora) });
  }
  return out.sort((a, b) => a.inicio - b.inicio);
}

// Primer partido de la jornada, adelantados incluidos: ahí se fija el once para toda la jornada.
export const primerPartido = (partidos = []) => Math.min(...partidos.map(p => p.ts).filter(t => t > 0));

// Hora de inicio del bloque principal de la jornada (sin adelantados ni aplazados).
export const inicioJornada = (partidos = []) => Math.min(...bloqueJornada(partidos).principal.map(p => p.ts).filter(t => t > 0));
// ¿Adelantado (se juega antes) o aplazado (después) respecto a su jornada?
export function tipoPartido(m, partidos = []) {
  const b = bloqueJornada(partidos);
  return b.adelantados.includes(m) ? "adelantado" : b.aplazados.includes(m) ? "aplazado" : null;
}

// Jornada en juego: desde que empieza el primer partido hasta que acaba el último (no se puede clausular).
// Solo cuenta el bloque principal: un adelantado o un aplazado no bloquea los clausulazos durante semanas.
export const jornadaEnJuego = (partidos = []) => {
  const { principal } = bloqueJornada(partidos);
  return principal.some(p => p.estado !== "fixture") && principal.some(p => p.estado !== "played");
};

// ¿Clausulazos cerrados? Con el bloque principal de la jornada en juego, o mientras se juega
// cualquier partido suelto (adelantado o aplazado) de las jornadas vivas.
const FINAL = new Set(["played", "postponed", "suspended", "cancelled"]);
export const partidoEnDirecto = (p, ahora = Date.now()) =>
  !!p && p.estado !== "fixture" && !FINAL.has(p.estado) && p.ts > ahora - 5 * 36e5 && p.ts <= ahora + 6e5;
export const clausulasCerradas = (jornadas = [], ahora = Date.now()) =>
  jornadas.filter(Boolean).some((jn, i) => (i === 0 && jornadaEnJuego(jn.partidos)) || (jn.partidos || []).some(p => partidoEnDirecto(p, ahora)));

// Votación: decidida cuando ya no puede cambiar o se acaba el plazo.
// Se aprueba con mayoría absoluta de los miembros de la liga.
export const mayoria = total => Math.floor(total / 2) + 1;
export function resultadoVoto(prop, ahora = Date.now(), total = 5) {
  const votos = Object.values(prop.votos || {});
  const si = votos.filter(v => v === true).length, no = votos.filter(v => v === false).length;
  const necesarios = mayoria(total);
  if (si >= necesarios) return "aprobada";
  if (total - no < necesarios) return "rechazada";
  if (ahora >= (prop.plazo || 0)) return si >= necesarios ? "aprobada" : "rechazada";
  return null;
}

// Equipos creados antes del arreglo del fallo de la plantilla aleatoria (ver firestore.rules).
export const ARREGLO_PLANTILLA = 1796161200000;

// Escala de color de los puntos, como Comuniazo: rojo (negativo), naranja, amarillo, verde y azul (10 o más).
export const nivelPts = x => (x == null || !Number.isFinite(+x) ? "nj" : +x < 0 ? "neg" : +x < 2 ? "mal" : +x < 5 ? "med" : +x < 10 ? "bien" : "top");
