// Dibuja en SVG la cara de un jugador a partir de sus medidas, en uno de sus tres estados de forma.
// Uso: node dibujar.mjs <entrada.json> <carpeta>   (entrada: [{ id, ropa, medidas }])
import fs from "node:fs";

export const ESTADOS = ["forma", "normal", "mala"];
const OJOS = [[33, 246, 161, 160, 159, 158, 157, 173, 133, 155, 154, 153, 145, 144, 163, 7], [263, 466, 388, 387, 386, 385, 384, 398, 362, 382, 381, 380, 374, 373, 390, 249]];
const CEJAS = [[70, 63, 105, 66, 107, 55, 65, 52, 53, 46], [300, 293, 334, 296, 336, 285, 295, 282, 283, 276]];
const TINTA = "#1c120e";

const num = v => v.toFixed(1);

// Trazado suave que pasa por los puntos (cerrado o abierto).
function curva(p, cerrada = true, t = 1 / 6) {
  const n = p.length;
  let d = `M${num(p[0][0])} ${num(p[0][1])}`;
  for (let i = 0; i < (cerrada ? n : n - 1); i++) {
    const a = cerrada || i ? p[(i - 1 + n) % n] : p[0], b = p[i], c = p[(i + 1) % n], e = cerrada || i + 2 < n ? p[(i + 2) % n] : p[n - 1];
    d += `C${num(b[0] + (c[0] - a[0]) * t)} ${num(b[1] + (c[1] - a[1]) * t)} ${num(c[0] - (e[0] - b[0]) * t)} ${num(c[1] - (e[1] - b[1]) * t)} ${num(c[0])} ${num(c[1])}`;
  }
  return d + (cerrada ? "Z" : "");
}

// Un <path> con relleno, borde y opacidad.
const trazo = (d, fill = "none", stroke = "none", ancho = 0, op = 1, extra = "") =>
  `<path d="${d}" fill="${fill}" stroke="${stroke}" stroke-width="${ancho}" opacity="${op}" stroke-linecap="round" stroke-linejoin="round" ${extra}/>`;
const PAR = 'fill-rule="evenodd"';

// Ropa, piel visible (cuello y orejas), sombra del cuello y cara con sus luces y sombras.
function busto(c) {
  const { m, P, fw, u, L } = c;
  const barbilla = [58, 172, 136, 150, 149, 176, 148, 152, 377, 400, 378, 379, 365, 397, 288].map(k => P[k]);
  const sombraCuello = curva([...barbilla, [P[288][0], P[152][1] + fw * .05], [P[152][0], P[152][1] + fw * .17], [P[58][0], P[152][1] + fw * .05]]);
  return trazo(m.ropa, c.ropa, "#1c1a20", 4 * u, 1, PAR) + trazo(m.skin, m.piel, L, 4 * u, 1, PAR)
    + `<clipPath id="s"><path d="${m.skin}" clip-rule="evenodd"/></clipPath><g clip-path="url(#s)">${trazo(sombraCuello, m.sombra, "none", 0, .75)}</g>`
    + trazo(m.cara, m.piel)
    + trazo(curva([P[132], ...barbilla, P[361]], false), "none", L, 3.5 * u, .8)
    + trazo(m.f_sombra, m.sombra, "none", 0, .8, PAR) + trazo(m.f_luz, m.luz, "none", 0, .7, PAR)
    + trazo(m.bs, m.bc, "none", 0, .28, PAR) + trazo(m.barba, m.bc, "none", 0, .82, PAR);
}

function nariz({ m, P, u, L }) {
  const linea = ks => curva(ks.map(k => P[k]), false);
  return trazo(linea([129, 49, 64, 98, 97, 2, 326, 327, 294, 279, 358]), "none", L, 3 * u, .75)
    + trazo(linea([75, 60, 99]), "none", L, 5 * u, .85) + trazo(linea([305, 290, 328]), "none", L, 5 * u, .85)
    + trazo(linea([193, 122, 196, 3]), "none", L, 2.5 * u, .3) + trazo(linea([168, 197, 5]), "none", m.luz, 9 * u, .8);
}

// Un ojo (0 o 1): en mala racha, párpado caído y ojera.
function ojo(c, i) {
  const { m, P, fw, u, L, estado } = c;
  let pts = OJOS[i].map(k => P[k]);
  if (estado === "mala") pts = pts.map((p, n) => (n > 0 && n < 8 ? [p[0], p[1] + (pts[16 - n][1] - p[1]) * .34] : p));
  const centro = P[i ? 473 : 468], r = Math.abs(P[i ? 474 : 469][0] - centro[0]) * 1.05;
  const circulo = (x, y, radio, fill) => `<circle cx="${x}" cy="${y}" r="${radio}" fill="${fill}"/>`;
  let s = `<clipPath id="o${i}"><path d="${curva(pts)}"/></clipPath>` + trazo(curva(pts), "#f4efec")
    + `<g clip-path="url(#o${i})">${circulo(centro[0], centro[1], r, m.iris)}${circulo(centro[0], centro[1], r * .48, "#120b08")}${circulo(centro[0] + r * .3, centro[1] - r * .35, r * .2, "#fff")}</g>`
    + trazo(curva(pts.slice(0, 9), false), "none", TINTA, 5.5 * u)
    + trazo(curva([...pts.slice(8), pts[0]], false), "none", L, 2 * u, .6)
    + trazo(curva((i ? [467, 260, 259, 257, 258, 286, 414] : [247, 30, 29, 27, 28, 56, 190]).map(k => P[k]), false), "none", L, 2 * u, .4);
  if (estado === "mala") s += trazo(curva((i ? [362, 381, 374, 390, 263] : [33, 163, 145, 154, 133]).map(k => [P[k][0], P[k][1] + fw * .055]), false), "none", "#5b3a63", 5 * u, .55);
  return s;
}

// Una ceja: se inclina y sube o baja según el estado.
function ceja(c, i) {
  const { m, P, fw, estado } = c;
  const pts = CEJAS[i].map(k => P[k]);
  const xs = pts.map(p => p[0]), cx = (Math.min(...xs) + Math.max(...xs)) / 2, cy = pts.reduce((a, p) => a + p[1], 0) / pts.length;
  const angulo = estado === "mala" ? (i ? 17 : -17) : estado === "forma" ? (i ? -2 : 2) : 0;
  const giro = `transform="translate(0 ${estado === "forma" ? -fw * .025 : 0}) rotate(${angulo} ${cx} ${cy})"`;
  const pelos = m.cejas_m[i] ? trazo(m.cejas_m[i], m.ceja, "none", 0, 1, `${giro} ${PAR}`) : "";
  return pelos + trazo(curva(pts), m.ceja, "none", 0, m.cejas_m[i] ? .55 : 1, giro);
}

// Boca: sonrisa abierta en forma, cerrada normal y hacia abajo en mala racha.
function boca({ m, P, u, L, estado }) {
  const izq = P[61], der = P[291], mw = der[0] - izq[0], mx = (izq[0] + der[0]) / 2, medio = (P[13][1] + P[14][1]) / 2;
  const curvatura = estado === "forma" ? -.085 : estado === "mala" ? .16 : 0;
  const ly = x => { const t = (x - mx) / (mw / 2); return medio + ((izq[1] + der[1]) / 2 - medio) * t * t * .5 + curvatura * mw * (t * t - .5); };
  const sup = [[61, 61], [40, 80], [37, 82], [0, 13], [267, 312], [270, 310], [291, 291]]
    .map(([o, n]) => [P[o][0], ly(P[o][0]) - (o === 61 || o === 291 ? 0 : Math.abs(P[n][1] - P[o][1]))]);
  const inf = [[321, 318], [314, 317], [17, 14], [84, 87], [91, 88]].map(([o, n]) => [P[o][0], ly(P[o][0]) + Math.abs(P[o][1] - P[n][1])]);
  const linea = sup.map(p => [p[0], ly(p[0])]);
  if (estado !== "forma") return trazo(curva([...sup, ...inf], true, .13), m.labio, "none", 0, .95) + trazo(curva(linea, false), "none", L, 4 * u);
  const hueco = mw * .17, abre = x => hueco * (1 - ((x - mx) / (mw / 2)) ** 2);
  const bajo = p => [p[0], p[1] + abre(p[0])];
  const dientes = [...linea.map(p => [p[0] * .94 + mx * .06, p[1] + 1]), ...[.55, 0, -.55].map(t => [mx + t * mw / 2, ly(mx + t * mw / 2) + hueco * .5 * (1 - t * t)])];
  return trazo(curva([...linea, ...inf.map(p => bajo([p[0], ly(p[0])]))], true, .12), "#5c2522", L, 3 * u)
    + trazo(curva(dientes, true, .1), "#fbf6f0")
    + trazo(curva([...sup, ...linea.slice().reverse()], true, .12), m.labio, L, 1.5 * u)
    + trazo(curva([linea[6], ...inf.map(bajo), linea[0], ...inf.slice().reverse().map(p => bajo([p[0], ly(p[0])]))], true, .1), m.labio, L, 1.5 * u);
}

// El pelo, siempre con la misma silueta.
const pelo = ({ m, u }) => trazo(m.pelo, m.pc, TINTA, 3.5 * u, 1, PAR) + trazo(m.pelo_o, m.po, "none", 0, .9, PAR) + trazo(m.pelo_c, m.pl, "none", 0, .85, PAR);

// Barba de varios días (solo en mala racha).
function barbaDescuidada({ P, fw, u }) {
  const mw = P[291][0] - P[61][0], mx = (P[61][0] + P[291][0]) / 2, medio = (P[13][1] + P[14][1]) / 2;
  let puntos = "";
  for (let i = 0; i < 230; i++) {
    const g = (i * 137.5 % 360) * Math.PI / 180, r = Math.sqrt((i + .5) / 230);
    const x = P[152][0] + Math.cos(g) * r * fw * .34, y = P[17][1] + Math.sin(g) * r * fw * .2;
    if (y < P[164][1] - 4 || (Math.abs(x - mx) < mw * .55 && Math.abs(y - medio) < mw * .22)) continue;
    puntos += `<circle cx="${num(x)}" cy="${num(y)}" r="${2.2 * u}"/>`;
  }
  return `<clipPath id="k"><path d="${curva(P && [10, 454, 288, 379, 152, 150, 58, 234].map(k => P[k]))}"/></clipPath><g clip-path="url(#k)" fill="#24140c" opacity=".55">${puntos}</g>`;
}

// Greñas sobre la frente y pelos sueltos por arriba (solo en mala racha).
function greñas({ m, fw, u }) {
  const largo = [.09, .17, .11, .22, .08, .15, .24, .10, .19, .12, .08], giro = [-.07, -.02, -.06, .03, -.03, .05, -.01, .07, .02, .08, .06];
  const mechones = m.raiz.map(([hx, hy], n) => {
    const l = fw * largo[n], g = fw * giro[n], a = fw * .022;
    return trazo(`M${hx - a} ${hy - fw * .03}C${hx - a * .5 + g * .1} ${hy + l * .35} ${hx + g * .9} ${hy + l * .55} ${hx + g} ${hy + l}C${hx + g * .45} ${hy + l * .55} ${hx + a * .6} ${hy + l * .3} ${hx + a} ${hy - fw * .035}Z`, n % 3 === 1 ? m.po : m.pc, TINTA, 1.2 * u);
  }).join("");
  const sueltos = m.alto.map(([hx, hy], n) => {
    const g = (n % 2 ? 1 : -1) * fw * (.04 + .012 * n), l = fw * (.07 + .015 * (n % 3));
    return trazo(`M${hx} ${hy + fw * .04}q${g * .1} ${-l} ${g} ${-l * 1.15}`, "none", m.pc, 3.5 * u);
  }).join("");
  return mechones + sueltos;
}

// Encuadre cuadrado centrado en la cara, sin fondo (el círculo y el color los pone la app).
function encuadre({ m, P, fw }) {
  const lado = P[152][1] + fw * .12 - m.arriba;
  return `${num(P[1][0] - lado / 2)} ${num(m.arriba)} ${num(lado)} ${num(lado)}`;
}

export function dibujar(medidas, estado, ropa) {
  const c = { m: medidas, P: medidas.P, fw: medidas.fw, u: medidas.fw / 300, L: medidas.linea, estado, ropa };
  let s = busto(c) + nariz(c) + ojo(c, 0) + ojo(c, 1) + ceja(c, 0) + ceja(c, 1) + boca(c) + pelo(c);
  if (estado === "mala") s += barbaDescuidada(c) + greñas(c);
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${encuadre(c)}" width="320" height="320">${s}</svg>`;
}

if (process.argv[2]) {
  const [entrada, carpeta] = process.argv.slice(2);
  for (const j of JSON.parse(fs.readFileSync(entrada))) {
    for (const e of ESTADOS) fs.writeFileSync(`${carpeta}/${j.id}-${e}.svg`, dibujar(j.medidas, e, j.ropa));
  }
}
