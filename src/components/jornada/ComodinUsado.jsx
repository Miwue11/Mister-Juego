// Botón apagado que sustituye a «Usar comodín» cuando ya lo has gastado: dice quién salió y quién entró.
export function ComodinUsado({ j }) {
  const c = j.miEquipo?.cambio;
  const nombre = id => j.porId[id]?.n || "";
  const aqui = c && c.jornada === j.jornadaJuego?.numero;
  return <button className="btn ghost" disabled>{aqui ? `Comodín usado: ${nombre(c.sale)} → ${nombre(c.entra)}` : "Comodín usado"}</button>;
}
