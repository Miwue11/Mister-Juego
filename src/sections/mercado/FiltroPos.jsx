// Chips para filtrar por puesto (Todos, PT, DF, MC, DL) con cuántos hay de cada uno.


// Chips de puesto con cuántos jugadores hay de cada uno.
export function FiltroPos({ pos, setPos, cuenta }) {
  return (
    <div className="chips">
      {[[0, "Todos"], [1, "PT"], [2, "DF"], [3, "MC"], [4, "DL"]].map(([v, l]) => (
        <button key={v} type="button" className={`chip-f ${pos === v ? "on" : ""}`} onClick={() => setPos(v)}>{l}{cuenta ? <small> {cuenta[v] || 0}</small> : null}</button>
      ))}
    </div>
  );
}
