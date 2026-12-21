// Puntos que enseñar de un jugador en directo: nada hasta que empieza su partido (o ya tiene puntos).
export const puntosVisibles = (vp, pts) => (vp?.empezado || pts ? pts : null);
