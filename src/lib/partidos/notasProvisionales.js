// ¿Falta alguna nota de los jugadores que ya han puntuado para algún miembro? Entonces sus puntos aún pueden cambiar.

export function notasProvisionales(j, pts) {
  if (j.jornadaJuego?.cerrada) return false;
  return Object.values(pts).some(r => r.detalle.some(d => {
    const vp = j.puntosEnVivo?.[d.quien];
    return !!vp?.fuentes && (vp.provisional || !Object.keys(vp.fuentes).length);
  }));
}
