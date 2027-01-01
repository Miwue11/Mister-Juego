// Confirmación con resumen de dinero antes de una acción con dinero (prevención de errores).
import { BotonUnaVez } from "./BotonUnaVez.jsx";

export function Confirmar({ lineas, okLabel, onOk, onCancel }) {
  return (
    <div className="confirmar" role="alertdialog" aria-label={okLabel}>
      {lineas.map(([k, v, cls]) => <div key={k} className="row"><span className="k">{k}</span><b className={cls || ""}>{v}</b></div>)}
      <div className="btns">
        <BotonUnaVez className="btn confirma cta" onClick={onOk}>{okLabel}</BotonUnaVez>
        <button className="btn rechaza" onClick={onCancel}>Cancelar</button>
      </div>
    </div>
  );
}
