// Registro compacto de una nota defensiva para guardarla en Firestore (mpr/j{n}) y enseñarla en la app.
import { marcarCorreccion } from "../defensa/estado.mjs";

const r2 = v => v == null ? null : Math.round(v * 100) / 100;

export function registroDe(n) {
  const e = n.desglose?.enCampo;
  return {
    nota: n.nota, estado: n.estado, bruta: r2(n.bruta), confianza: n.confianza, minutos: n.minutos,
    provisional: n.provisional, parcial: !!n.parcial, rol: n.rol, perfil: n.perfil,
    xg: r2(e?.xgEncajado), goles: e?.golesEncajados ?? null, impacto: r2(e?.impacto),
    faltas: n.desglose?.faltasNetas ?? null, faltasEsperadas: n.desglose?.faltasEsperadas ?? null, castigo: r2(n.desglose?.castigo),
    remates: n.rol === "portero" ? n.desglose?.remates ?? null : null, golesEvitados: r2(n.desglose?.golesEvitados),
    version: n.version
  };
}

// Mezcla las notas nuevas con las guardadas (`corregido` si una disponible cambió) y dice si algo cambió.
export function fusionar(previos = {}, nuevos, correccion = marcarCorreccion) {
  const jugadores = { ...previos };
  let cambio = false;
  for (const [id, nuevo] of Object.entries(nuevos)) {
    const final = correccion(previos[id], nuevo);
    if (JSON.stringify(final) !== JSON.stringify(previos[id])) { jugadores[id] = final; cambio = true; }
  }
  return { jugadores, cambio };
}
