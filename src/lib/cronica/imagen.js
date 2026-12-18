// Imagen de la crónica para mandarla al grupo: un cromo de 1080×1350 con los colores del tema actual,
// el número de la jornada y sus líneas. Se dibuja en un lienzo y sale como PNG (Blob).

const ANCHO = 1080, ALTO = 1350, MARGEN = 80;

// Color de una variable del tema (con uno de reserva si no está).
const colorTema = (v, reserva) => getComputedStyle(document.documentElement).getPropertyValue(v).trim() || reserva;

// Corta un texto con «…» para que quepa en el ancho dado.
function ajustar(ctx, texto, ancho) {
  if (ctx.measureText(texto).width <= ancho) return texto;
  let t = texto;
  while (t.length > 1 && ctx.measureText(t + "…").width > ancho) t = t.slice(0, -1);
  return t + "…";
}

// Cabecera: liga y número de la jornada.
function cabecera(ctx, liga, numero, tinta, acento) {
  ctx.fillStyle = acento;
  ctx.font = '700 40px "Saira Semi Condensed", sans-serif';
  ctx.fillText(ajustar(ctx, (liga || "La Liguilla").toUpperCase(), ANCHO - 2 * MARGEN), MARGEN, 150);
  ctx.fillStyle = tinta;
  ctx.font = '700 150px "Saira Semi Condensed", sans-serif';
  ctx.fillText(`JORNADA ${numero}`, MARGEN, 300);
}

// Una línea de la crónica: etiqueta pequeña, miembro y el dato.
function linea(ctx, l, y, colores) {
  ctx.fillStyle = colores.suave;
  ctx.font = '600 32px Inter, sans-serif';
  ctx.fillText(l.k.toUpperCase(), MARGEN, y);
  ctx.fillStyle = colores.tinta;
  ctx.font = '700 56px "Saira Semi Condensed", sans-serif';
  ctx.fillText(ajustar(ctx, l.quien, ANCHO - 2 * MARGEN), MARGEN, y + 66);
  ctx.font = '500 36px Inter, sans-serif';
  ctx.fillText(ajustar(ctx, l.v, ANCHO - 2 * MARGEN), MARGEN, y + 116);
}

// lineas: las de lineasCronica(); devuelve una promesa con el PNG.
export async function imagenCronica({ liga, numero, lineas }) {
  await document.fonts?.ready;
  const lienzo = document.createElement("canvas");
  lienzo.width = ANCHO; lienzo.height = ALTO;
  const ctx = lienzo.getContext("2d");
  const colores = { fondo: colorTema("--band", "#1d3a24"), tinta: colorTema("--band-ink", "#ffffff"), suave: colorTema("--band-mut", "#c4ae94"), acento: colorTema("--accent", "#e29a5c") };
  ctx.fillStyle = colores.fondo; ctx.fillRect(0, 0, ANCHO, ALTO);
  ctx.fillStyle = colores.acento; ctx.fillRect(MARGEN, 340, 160, 8);
  cabecera(ctx, liga, numero, colores.tinta, colores.acento);
  // Cada bloque ocupa unos 120 px; el hueco entre bloques se reparte según cuántos haya.
  const paso = Math.min(175, (ALTO - 140 - 430 - 120) / Math.max(1, lineas.length - 1));
  lineas.slice(0, 6).forEach((l, i) => linea(ctx, l, 430 + i * paso, colores));
  ctx.fillStyle = colores.suave; ctx.font = '600 30px Inter, sans-serif';
  ctx.fillText("La Liguilla", MARGEN, ALTO - 60);
  return new Promise((ok, mal) => lienzo.toBlob(b => (b ? ok(b) : mal(new Error("No se pudo hacer la imagen"))), "image/png"));
}
