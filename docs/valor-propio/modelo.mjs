// Prototipo del valor de mercado propio (VALOR-001). Solo estudio: nadie lo importa, ni la app ni el árbitro.
// Todo en millones. Sin red ni base de datos: recibe números y devuelve números.

export const PARAMS = {
  minimo: 0.16,            // precio más bajo
  techo: 26,               // precio al que nadie llega
  suelo: 1.56,             // puntos MPR por partido de un jugador de relleno: por debajo, precio mínimo
  escala: 4.14,            // cuántos puntos por encima del suelo hacen falta para acercarse al techo
  relleno: 1.12,           // puntos MPR esperados de quien está en el precio mínimo
  pesoCalidad: 10,         // el precio de partida cuenta como 10 partidos jugados
  pesoPresencia: 4,        // …y como 4 partidos para saber si juega
  olvidoCalidad: 30,       // partidos en los que un resultado pierde la mitad de su peso
  olvidoPresencia: 3,
  topeDiario: 0.05,        // subida o bajada máxima de un día
  rapidez: 0.1,            // parte de la distancia al objetivo que se recorre cada día
  factorPortero: 1.25,     // el MPR ve menos trabajo del portero: sus puntos esperados cuentan un 25 % más para el precio
  inercia: 0.8,            // en un parón, cuánto acaba pesando la forma reciente
  mitadInercia: 14,        // días de parón en los que esa forma alcanza la mitad de su peso
  diasNormales: 4,         // hasta aquí es el descanso normal entre partidos
  partidosForma: 5
};

const limitar = (x, a, b) => Math.min(b, Math.max(a, x));

// De puntos MPR esperados por partido a precio: crece cada vez más deprisa y luego se frena sin llegar nunca al techo.
export const precioDe = (e, p = PARAMS, escala = p.escala) =>
  Math.min(p.techo - 0.01, p.minimo + (p.techo - p.minimo) * (1 - Math.exp(-((Math.max(0, e - p.suelo) / escala) ** 2))));
export const esperadosDe = (precio, p = PARAMS) => precio <= p.minimo + 0.01 ? p.relleno
  : p.suelo + p.escala * Math.sqrt(-Math.log(1 - Math.min(0.9995, (precio - p.minimo) / (p.techo - p.minimo))));

// Puntos esperados que cuentan para el precio: iguales para todos menos para los porteros.
export const segunPuesto = (e, portero, p = PARAMS) => portero ? e * p.factorPortero : e;

// Punto de partida: qué presencia y qué calidad explican el precio inicial de un jugador.
export function semilla(precio, portero = false, p = PARAMS) {
  const e = esperadosDe(precio, p);
  const presencia = limitar(0.45 + (0.5 * (e - 1)) / 3.5, 0.25, 0.93);
  return { presencia, calidad: e / presencia / (portero ? p.factorPortero : 1) };
}

// Un paso de una media con olvido: lo anterior pierde fuerza (también el precio de partida) y entra el dato nuevo.
const paso = ([suma, peso], x, mitad) => { const d = 0.5 ** (1 / mitad); return [d * suma + x, d * peso + 1]; };

// Puntos esperados por partido del equipo = probabilidad de jugar × puntos cuando juega.
// `partidos`, del más antiguo al más reciente: puntos, null si no jugó, "baja" si estaba lesionado o sancionado
// (una baja confirmada no enseña nada sobre si es titular, así que no cuenta).
export function puntosEsperados(sem, partidos, p = PARAMS) {
  let presencia = [p.pesoPresencia * sem.presencia, p.pesoPresencia];
  let calidad = [p.pesoCalidad * sem.calidad, p.pesoCalidad];
  for (const x of partidos) {
    if (x === "baja") continue;
    presencia = paso(presencia, x === null ? 0 : 1, p.olvidoPresencia);
    if (x !== null) calidad = paso(calidad, x, p.olvidoCalidad);
  }
  return (presencia[0] / presencia[1]) * (calidad[0] / calidad[1]);
}

// En un parón el precio sigue vivo: cada día sin partido pesa más la media de los últimos (0 si no jugó, sin contar bajas).
// `dias`: los que lleva su equipo sin jugar. Al volver el fútbol, el efecto desaparece solo.
export function conInercia(esperados, partidos, dias, p = PARAMS) {
  const ultimos = partidos.filter(x => x !== "baja").slice(-p.partidosForma);
  const extra = Math.max(0, dias - p.diasNormales);
  if (!ultimos.length || !extra) return esperados;
  const forma = ultimos.reduce((a, x) => a + (x ?? 0), 0) / ultimos.length;
  return esperados + p.inercia * (1 - 0.5 ** (extra / p.mitadInercia)) * (forma - esperados);
}

// Precios objetivo de todos, con la suma total fija (`masa`): se busca la escala que la cumple, así el techo se respeta siempre.
// Si con esos puntos esperados no hay escala que dé esa suma, avisa en vez de devolver otra (lo vio ChatGPT).
export function objetivos(esperados, masa, p = PARAMS) {
  const con = escala => esperados.map(e => precioDe(e, p, escala));
  let a = 0.5, b = 40;
  for (let i = 0; i < 50; i++) {
    const m = (a + b) / 2;
    if (con(m).reduce((x, y) => x + y, 0) > masa) a = m; else b = m;
  }
  const precios = con((a + b) / 2), suma = precios.reduce((x, y) => x + y, 0);
  if (Math.abs(suma - masa) > 1e-3 * masa) throw new RangeError(`Suma imposible: se piden ${masa} M y salen ${suma.toFixed(2)} M`);
  return precios;
}

// Primer precio propio: entra ya entre el mínimo y el techo. El ±5 % diario cuenta desde el día siguiente.
export const apertura = (precio, p = PARAMS) => limitar(precio, p.minimo, p.techo - 0.01);

// Precio objetivo en una liga: suma su ajuste de demanda, que se encoge cerca del techo para no pasarlo.
export const objetivoLocal = (base, ajuste, p = PARAMS) =>
  Math.max(p.minimo, base * (1 + (ajuste > 0 ? ajuste * (1 - base / p.techo) : ajuste)));

// Precio de mañana: se acerca al objetivo sin pasar nunca del ±5 %, contado ya el redondeo a miles de euros.
export function precioSiguiente(precio, objetivo, p = PARAMS) {
  const distancia = Math.log(objetivo / precio);
  const libre = Math.round(1000 * precio * Math.exp(p.topeDiario * Math.tanh((p.rapidez * distancia) / p.topeDiario)));
  const bajo = Math.max(Math.round(1000 * p.minimo), Math.ceil(1000 * precio * (1 - p.topeDiario) - 1e-6));
  const alto = Math.floor(1000 * precio * (1 + p.topeDiario) + 1e-6);
  return limitar(libre, bajo, alto) / 1000;
}

// Ajuste de cada liga tras un cierre (idea de ChatGPT): manda la segunda puja, y si nadie puja pudiendo, baja.
// `pujas`: cantidades válidas de mánagers distintos. `expuesto`: estuvo en venta el ciclo entero y al menos dos podían pagarlo.
export function ajusteLiga(anterior, precio, pujas, expuesto) {
  const segunda = [...pujas].sort((a, b) => b - a)[1];
  const senal = segunda ? 0.02 + 0.2 * limitar(segunda / precio - 1, 0, 0.2) : !pujas.length && expuesto ? -0.02 : 0;
  return limitar(0.9 * anterior + senal, -0.2, 0.2);
}

// Parte de los premios que se paga en la jornada siguiente (idea de ChatGPT).
// `gastado`: media reciente de lo que se queda la liga; `inicial` y `actual`: dinero de todos; `tope`: premios completos.
// `fondo`: dinero ya retirado y aún no repartido. Solo se usa para llegar hasta la mitad de los premios.
export function factorPremios(gastado, inicial, actual, tope, fondo = 0) {
  if (!(tope > 0)) return 0;
  const k = limitar((gastado + 0.25 * (inicial - actual)) / tope, 0, 1);
  return k >= 0.5 ? k : Math.min(0.5, k + Math.max(0, fondo) / tope);
}

// Fondo tras una jornada: entra lo que se quedó la liga y salen los premios pagados.
export const fondoSiguiente = (fondo, retirado, pagado) => Math.max(0, fondo + retirado - pagado);
