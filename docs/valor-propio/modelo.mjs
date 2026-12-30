// Prototipo del valor de mercado propio (VALOR-001). Solo estudio: nadie lo importa, ni la app ni el árbitro.
// Todo en millones. Sin red ni base de datos: recibe números y devuelve números.

export const PARAMS = {
  minimo: 0.16,            // precio más bajo
  suelo: 1.3,              // puntos por partido de un jugador de relleno: por debajo, precio mínimo
  escala: 0.68,            // puntos por encima del suelo que valen 1 M
  exponente: 1.5,          // cuánto más caro es un crack que un jugador normal
  mediaPuesto: { 1: 4.47, 2: 3.59, 3: 4.02, 4: 4.43 }, // puntos medios cuando juega (J1-J17)
  pesoCalidad: 10,         // el precio de partida cuenta como 10 partidos jugados
  pesoPresencia: 4,        // …y como 4 partidos para saber si juega
  olvidoCalidad: 30,       // partidos en los que un resultado pierde la mitad de su peso
  olvidoPresencia: 3,
  topeDiario: 0.05,        // subida o bajada máxima de un día (escala logarítmica)
  rapidez: 0.2             // parte de la distancia al objetivo que se recorre cada día
};

const limitar = (x, a, b) => Math.min(b, Math.max(a, x));

// De puntos esperados por partido a precio, y al revés.
export const precioDe = (e, p = PARAMS) => p.minimo + (Math.max(0, e - p.suelo) / p.escala) ** p.exponente;
export const esperadosDe = (precio, p = PARAMS) =>
  precio <= p.minimo + 0.01 ? 0.9 : p.suelo + p.escala * (precio - p.minimo) ** (1 / p.exponente);

// Punto de partida: qué presencia y qué calidad explican el precio inicial de un jugador.
export function semilla(precio, p = PARAMS) {
  const e = esperadosDe(precio, p);
  const presencia = limitar(0.45 + (0.5 * (e - 1)) / 3.5, 0.25, 0.93);
  return { presencia, calidad: e / presencia };
}

// Media con olvido que arranca en `inicio` con el peso de `k` partidos. `datos` va del más antiguo al más reciente.
export function mediaConOlvido(datos, inicio, k, mitad) {
  let peso = k, suma = k * inicio;
  datos.forEach((x, i) => { const w = 0.5 ** ((datos.length - 1 - i) / mitad); peso += w; suma += w * x; });
  return suma / peso;
}

// Olvido por partidos del equipo: cada resultado se descuenta según lo lejos que queda, haya jugado o no después.
function calidadDe(partidos, inicio, p) {
  let peso = p.pesoCalidad, suma = p.pesoCalidad * inicio;
  partidos.forEach((pts, i) => {
    if (pts === null) return;
    const w = 0.5 ** ((partidos.length - 1 - i) / p.olvidoCalidad); peso += w; suma += w * pts;
  });
  return suma / peso;
}

// Puntos esperados por partido del equipo = probabilidad de jugar × puntos cuando juega.
// `partidos`: puntos de cada partido de su equipo, null si no jugó.
export function puntosEsperados(sem, partidos, p = PARAMS) {
  const presencia = mediaConOlvido(partidos.map(x => (x === null ? 0 : 1)), sem.presencia, p.pesoPresencia, p.olvidoPresencia);
  return presencia * calidadDe(partidos, sem.calidad, p);
}

// Precios objetivo de todos, con la suma total fija (`masa`): el mercado no se infla ni se desinfla solo.
export function objetivos(esperados, masa, p = PARAMS) {
  const extra = esperados.map(e => precioDe(e, p) - p.minimo);
  const suma = extra.reduce((a, x) => a + x, 0);
  const c = suma > 0 ? (masa - p.minimo * esperados.length) / suma : 0;
  return extra.map(x => p.minimo + c * x);
}

// Precio de mañana: se acerca al objetivo sin pasar nunca del tope diario.
export function precioSiguiente(precio, objetivo, p = PARAMS) {
  const distancia = Math.log(objetivo / precio);
  return Math.max(p.minimo, precio * Math.exp(p.topeDiario * Math.tanh((p.rapidez * distancia) / p.topeDiario)));
}
