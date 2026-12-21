// Colores de la imagen de la crónica sacados del tema que tiene puesto quien la comparte (paleta y modo
// claro u oscuro), leyendo los tokens de tema.css y paletas.css. Así la imagen sale como su app.

// Valor de un token de color de la página, o el de reserva si no está.
function token(estilo, nombre, reserva) {
  return estilo.getPropertyValue(nombre).trim() || reserva;
}

// Mezcla dos colores #rrggbb: p es la parte (0-1) del segundo.
export function mezcla(a, b, p) {
  const n = c => [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16));
  if (!/^#[0-9a-f]{6}$/i.test(a) || !/^#[0-9a-f]{6}$/i.test(b)) return a;
  const [x, y] = [n(a), n(b)];
  return "#" + x.map((v, i) => Math.round(v + (y[i] - v) * p).toString(16).padStart(2, "0")).join("");
}

// Colores de la imagen: banda y pie del color de cabecera, papel y cromos de los fondos, tonos del tema.
export function coloresTema(raiz = document.documentElement) {
  const e = getComputedStyle(raiz);
  const t = (n, r) => token(e, n, r);
  const banda = t("--band", "#1d3a24"), tiza = t("--band-ink", "#f2ead6");
  return {
    C: { verde: banda, franja: mezcla(banda, tiza, 0.07), tiza, tizaMut: t("--band-mut", "#b9b8a2"),
      cobre: t("--band-accent", "#e38a45"), carbon: mezcla(banda, "#000000", 0.35),
      papel: t("--sunk", "#d6d8bd"), cromo: t("--panel", "#f3f2e2"), borde: t("--line", "#bec19e"),
      tinta: t("--ink", "#1a2314"), suave: t("--mut", "#4a5540"), placa: "#1c2a36", filo: "#8db4cc" },
    TONO: { oro: t("--gold", "#6f4d08"), cobre: t("--accent", "#a24a22"), bien: t("--ok", "#2f5a2a"), mal: t("--bad", "#a8261c") },
  };
}
