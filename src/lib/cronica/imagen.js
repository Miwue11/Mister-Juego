// Imagen de la crónica para mandarla al grupo: un cartel de 1080×1350 como el programa de un partido.
// Arriba, la banda de césped con lluvia, el escudo y «Jornada N»; en medio, sobre papel, el ganador con
// sus puntos en una placa de marcador y el resto de líneas en cromos de dos en dos; abajo, el pie del club.
// Colores fijos de la identidad (DESIGN.md), iguales en tema claro y oscuro. Sale como PNG (Blob).
import { createElement } from "react";
import { trazoIcono } from "../../components/Iconos.jsx";
import { Escudo } from "../../components/Escudo.jsx";
import { memberColor, memberStyle } from "../members.js";

const ANCHO = 1080, ALTO = 1350, M = 64;
const BANDA = 400, PIE = 90;
const C = { verde: "#22472a", franja: "#2a5432", tiza: "#f2ead6", tizaMut: "#d2cbb6", cobre: "#e38a45", carbon: "#1a1008",
  papel: "#f2ead6", cromo: "#fbf7ec", borde: "#d2c6aa", tinta: "#1a1008", suave: "#5a4c3a", placa: "#1c2a36", filo: "#8db4cc" };
// Colores de cada tono de línea, oscuros para leerse sobre el papel (≥ 4,5:1).
const TONO = { oro: "#7a5600", cobre: "#a3481a", bien: "#2d6a35", mal: "#b3261e" };
const SAIRA = '"Saira Semi Condensed", sans-serif', INTER = "Inter, sans-serif";

// Corta un texto con «…» para que quepa en el ancho dado.
function ajustar(ctx, texto, ancho) {
  if (ctx.measureText(texto).width <= ancho) return texto;
  let t = texto;
  while (t.length > 1 && ctx.measureText(t + "…").width > ancho) t = t.slice(0, -1);
  return t + "…";
}

// Escribe un texto con su fuente y color.
function texto(ctx, t, x, y, fuente, color, ancho) {
  ctx.font = fuente; ctx.fillStyle = color;
  ctx.fillText(ancho ? ajustar(ctx, t, ancho) : t, x, y);
}

// Rectángulo con esquinas redondeadas, relleno y con borde opcional.
function caja(ctx, x, y, w, h, r, fondo, borde) {
  ctx.beginPath(); ctx.roundRect(x, y, w, h, r);
  ctx.fillStyle = fondo; ctx.fill();
  if (borde) { ctx.lineWidth = 2; ctx.strokeStyle = borde; ctx.stroke(); }
}

// Icono de línea de la app, de lado t, en su color.
function icono(ctx, n, x, y, t, color) {
  const d = trazoIcono(n);
  if (!d) return;
  ctx.save(); ctx.translate(x, y); ctx.scale(t / 24, t / 24);
  ctx.lineWidth = 2; ctx.lineCap = "round"; ctx.lineJoin = "round"; ctx.strokeStyle = color;
  ctx.stroke(new Path2D(d)); ctx.restore();
}

// Ficha redonda de un miembro con su color y su inicial.
function ficha(ctx, m, x, y, r) {
  ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fillStyle = memberColor(m); ctx.fill();
  ctx.textAlign = "center"; ctx.textBaseline = "middle";
  const tinta = memberStyle(m)?.["--mc-on"] || "#ffffff";
  texto(ctx, String(m || "?").charAt(0).toUpperCase(), x, y + 2, `700 ${Math.round(r * 1.1)}px ${SAIRA}`, tinta);
  ctx.textAlign = "left"; ctx.textBaseline = "alphabetic";
}

// Carga el escudo de la app (el mismo componente de React) como imagen para el lienzo.
async function imagenEscudo() {
  const { renderToStaticMarkup } = await import("react-dom/server");
  const svg = renderToStaticMarkup(createElement(Escudo, { t: 120, titulo: "" })).replace("<svg", '<svg xmlns="http://www.w3.org/2000/svg"');
  const img = new Image();
  img.src = "data:image/svg+xml;charset=utf-8," + encodeURIComponent(svg);
  await img.decode();
  return img;
}

// Banda de arriba: césped con franjas, lluvia, filo cobre, liga, «Crónica» y «Jornada N», y el escudo.
function banda(ctx, liga, numero, escudo) {
  ctx.fillStyle = C.verde; ctx.fillRect(0, 0, ANCHO, BANDA);
  ctx.fillStyle = C.franja;
  for (let x = 120; x < ANCHO; x += 240) ctx.fillRect(x, 0, 120, BANDA);
  ctx.strokeStyle = "rgba(242,234,214,.22)"; ctx.lineWidth = 3;
  for (let i = 0; i < 26; i++) {
    const x = (i * 157) % ANCHO, y = (i * 89) % (BANDA - 60);
    ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x - 14, y + 44); ctx.stroke();
  }
  ctx.fillStyle = C.cobre; ctx.fillRect(0, BANDA - 12, ANCHO, 12);
  if (escudo) ctx.drawImage(escudo, ANCHO - M - 160, 60, 160, 176);
  texto(ctx, (liga || "La Liguilla").toUpperCase(), M, 120, `700 40px ${SAIRA}`, C.cobre, ANCHO - 2 * M - 200);
  texto(ctx, "CRÓNICA", M, 180, `700 34px ${SAIRA}`, C.tizaMut);
  texto(ctx, `JORNADA ${numero}`, M, 330, `700 150px ${SAIRA}`, C.tiza, ANCHO - 2 * M);
}

// Ganador: etiqueta, ficha y nombre grandes, el premio y los puntos en una placa de marcador.
function ganador(ctx, l, y) {
  icono(ctx, "trofeo", M, y, 40, TONO.oro);
  texto(ctx, "GANA LA JORNADA", M + 56, y + 32, `700 32px ${SAIRA}`, TONO.oro);
  ficha(ctx, l.quien, M + 44, y + 120, 44);
  texto(ctx, l.quien, M + 108, y + 146, `700 88px ${SAIRA}`, C.tinta, 560);
  texto(ctx, `${l.extra} de premio`, M + 108, y + 196, `600 34px ${INTER}`, TONO.bien);
  const px = ANCHO - M - 250;
  caja(ctx, px, y + 50, 250, 160, 16, C.placa);
  ctx.fillStyle = C.filo; ctx.fillRect(px, y + 202, 250, 8);
  ctx.textAlign = "center";
  texto(ctx, l.cifra, px + 125, y + 158, `700 110px ${SAIRA}`, C.tiza);
  texto(ctx, "PUNTOS", px + 125, y + 192, `700 24px ${SAIRA}`, C.tizaMut);
  ctx.textAlign = "left";
}

// Cromo de una línea: icono y etiqueta en su tono, ficha y nombre del miembro y el dato.
function cromo(ctx, l, x, y, w, h) {
  caja(ctx, x, y, w, h, 16, C.cromo, C.borde);
  const tono = TONO[l.tono] || C.suave;
  icono(ctx, l.icono, x + 24, y + 20, 30, tono);
  texto(ctx, l.k.toUpperCase(), x + 66, y + 44, `700 26px ${SAIRA}`, tono, w - 90);
  ficha(ctx, l.quien, x + 42, y + 90, 18);
  texto(ctx, l.quien, x + 72, y + 104, `700 42px ${SAIRA}`, C.tinta, w - 96);
  texto(ctx, l.v, x + 24, y + Math.max(148, h - 22), `500 28px ${INTER}`, C.suave, w - 48);
}

// Pie: franja carbón con el nombre del juego.
function pie(ctx, numero) {
  ctx.fillStyle = C.carbon; ctx.fillRect(0, ALTO - PIE, ANCHO, PIE);
  texto(ctx, "LA LIGUILLA", M, ALTO - 34, `700 36px ${SAIRA}`, C.tiza);
  ctx.textAlign = "right";
  texto(ctx, `Jornada ${numero}`, ANCHO - M, ALTO - 34, `600 30px ${INTER}`, C.tizaMut);
  ctx.textAlign = "left";
}

// lineas: las de lineasCronica(); devuelve una promesa con el PNG.
export async function imagenCronica({ liga, numero, lineas }) {
  await document.fonts?.ready;
  const escudo = await imagenEscudo().catch(() => null);
  const lienzo = document.createElement("canvas");
  lienzo.width = ANCHO; lienzo.height = ALTO;
  const ctx = lienzo.getContext("2d");
  ctx.fillStyle = C.papel; ctx.fillRect(0, 0, ANCHO, ALTO);
  banda(ctx, liga, numero, escudo);
  const gana = lineas.find(l => l.clave === "gana");
  if (gana) ganador(ctx, gana, BANDA + 36);
  const resto = lineas.filter(l => l !== gana).slice(0, 6);
  const arriba = gana ? BANDA + 266 : BANDA + 44;
  const filas = Math.max(1, Math.ceil(resto.length / 2));
  const hueco = 20, w = (ANCHO - 2 * M - hueco) / 2;
  const h = Math.min(190, (ALTO - PIE - 36 - arriba - hueco * (filas - 1)) / filas);
  // Con un número impar, el último cromo ocupa el ancho entero.
  resto.forEach((l, i) => {
    const solo = i === resto.length - 1 && i % 2 === 0;
    cromo(ctx, l, M + (i % 2) * (w + hueco), arriba + Math.floor(i / 2) * (h + hueco), solo ? 2 * w + hueco : w, h);
  });
  pie(ctx, numero);
  return new Promise((ok, mal) => lienzo.toBlob(b => (b ? ok(b) : mal(new Error("No se pudo hacer la imagen"))), "image/png"));
}
