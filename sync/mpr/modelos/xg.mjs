// xG propio de un remate: regresión logística con distancia, ángulo de tiro y cabezazo, ajustada con StatsBomb abierto.
// Entrada: coordenadas en la escala de ESPN (0-100 a lo largo y a lo ancho, 100 = línea de gol rival, 50 = centro).
// Son un xG sencillo (sin presión, tipo de pase ni posición del portero): sirve para ordenar el peligro, no para sustituir a un proveedor.

const sigmoide = z => 1 / (1 + Math.exp(-z));

// Distancia (m) y ángulo (rad) a la portería desde un punto de la escala 0-100 de ESPN.
export function geometriaDeRemate(x, y, campo) {
  const dx = (100 - x) * campo.largo / 100;
  const dy = (y - 50) * campo.ancho / 100;
  return { distancia: Math.hypot(dx, dy), angulo: Math.atan2(campo.anchoPorteria * dx, dx * dx + dy * dy - (campo.anchoPorteria / 2) ** 2) };
}

export function xgDeRemate({ x, y, cabeza = false, penalti = false, xgFijo = null }, cfg) {
  if (xgFijo != null) return xgFijo;
  if (penalti) return cfg.xgPenalti;
  const { distancia, angulo } = geometriaDeRemate(x, y, cfg.campo);
  const [c0, c1, c2, c3] = cfg.coeficientes;
  return sigmoide(c0 + c1 * Math.log(Math.max(distancia, 1)) + c2 * Math.max(angulo, 0) + c3 * (cabeza ? 1 : 0));
}
