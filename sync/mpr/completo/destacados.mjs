// Lo más llamativo de una nota, en frases cortas: positivas y negativas, para explicar la nota sin enseñar toda la tabla.

export function destacados(dim, entrada, cfg) {
  const out = [], a = dim.A?.componentes, c = dim.C?.componentes, e = entrada.estadisticas;
  const alto = cfg.destacados.alto, bajo = cfg.destacados.bajo;
  if (a?.goles) out.push({ signo: 1, texto: `${a.goles} ${a.goles === 1 ? "gol" : "goles"}` });
  if (a?.asistencias) out.push({ signo: 1, texto: `${a.asistencias} ${a.asistencias === 1 ? "asistencia" : "asistencias"}` });
  if (c?.oc) out.push({ signo: 1, texto: `${c.oc} gran${c.oc === 1 ? "" : "des"} ocasion${c.oc === 1 ? "" : "es"} creada${c.oc === 1 ? "" : "s"}` });
  if (dim.C && dim.C.S >= alto && !c?.oc) out.push({ signo: 1, texto: "Crea peligro" });
  if (dim.D && dim.D.S >= alto) out.push({ signo: 1, texto: entrada.rol === "portero" ? "Portería muy segura" : "Defensa sólida con él en el campo" });
  if (a?.propias) out.push({ signo: -1, texto: "Gol en propia" });
  if (a?.penaltisFallados) out.push({ signo: -1, texto: "Penalti fallado" });
  if (a?.grandesFalladas) out.push({ signo: -1, texto: `${a.grandesFalladas} gran${a.grandesFalladas === 1 ? "" : "des"} ocasion${a.grandesFalladas === 1 ? "" : "es"} fallada${a.grandesFalladas === 1 ? "" : "s"}` });
  if (e.penaltisCometidos) out.push({ signo: -1, texto: "Penalti cometido" });
  if (e.rojas) out.push({ signo: -1, texto: "Expulsado" });
  if (dim.D && dim.D.S <= bajo && !e.rojas) out.push({ signo: -1, texto: "Su equipo concedió mucho con él" });
  return out;
}
