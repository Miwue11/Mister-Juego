// Confirmación con resumen de dinero antes de una acción con dinero (prevención de errores).
export function Confirmar({ lineas, okLabel, onOk, onCancel, peligro }) {
  return (
    <div className="confirmar" role="alertdialog" aria-label={okLabel}>
      {lineas.map(([k, v, cls]) => <div key={k} className="row"><span className="k">{k}</span><b className={cls || ""}>{v}</b></div>)}
      <div className="btns">
        <button className={`btn ${peligro ? "bad-solid" : "ok"} cta`} onClick={onOk}>{okLabel}</button>
        <button className="btn ghost" onClick={onCancel}>Cancelar</button>
      </div>
    </div>
  );
}
