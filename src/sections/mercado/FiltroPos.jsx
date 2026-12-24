// Fila de filtros del mercado: los puestos (Todos, PT, DF, MC, DL) y el botón «Filtros», siempre a la vista,
// que abre la hoja con el resto y dice cuántos hay puestos.

// Chips de puesto y botón de los demás filtros.
export function FiltroPos({ pos, setPos, activos, onFiltros }) {
  return (
    <div className="filtro-fila">
      <div className="chips" role="group" aria-label="Puesto">
        {[[0, "Todos"], [1, "PT"], [2, "DF"], [3, "MC"], [4, "DL"]].map(([v, l]) => (
          <button key={v} type="button" className={`chip-f ${pos === v ? "on" : ""}`} aria-pressed={pos === v} onClick={() => setPos(v)}>{l}</button>
        ))}
      </div>
      <button type="button" className={`chip-f ${activos ? "on" : ""}`} aria-haspopup="dialog" aria-label={activos ? `Filtros, ${activos} puestos` : "Filtros"} onClick={onFiltros}>Filtros{activos ? <b> {activos}</b> : null}</button>
    </div>
  );
}
