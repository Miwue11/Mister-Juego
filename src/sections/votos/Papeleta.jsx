// Papeleta de una votación partida en dos: a un lado el Sí y al otro el No, cada uno con quién lo ha votado y
// su botón; debajo, quién falta. Solo cuentan los miembros que siguen en la liga.
import { Miembro } from "../../components/ui.jsx";

// Un lado de la papeleta; sin `onVotar`, solo se mira.
function Lado({ si, quienes, elegido, onVotar }) {
  const nombre = si ? "sí" : "no";
  return (
    <div className={`papeleta-lado ${si ? "si" : "no"} ${elegido ? "elegido" : ""}`}>
      <span className="papeleta-k">{nombre}</span>
      <b>{quienes.length}</b>
      <span className="papeleta-quien">{quienes.map(m => <Miembro key={m} m={m} />)}</span>
      {onVotar && <button type="button" aria-pressed={elegido} onClick={() => onVotar(si)}>{elegido ? `Tu voto: ${nombre}` : `Votar ${nombre}`}</button>}
    </div>
  );
}

export function Papeleta({ votos, miembros, me, onVotar }) {
  const con = v => miembros.filter(m => votos[m] === v);
  const faltan = miembros.filter(m => votos[m] === undefined);
  return (
    <>
      <div className="papeleta">
        <Lado si quienes={con(true)} elegido={votos[me] === true} onVotar={onVotar} />
        <Lado si={false} quienes={con(false)} elegido={votos[me] === false} onVotar={onVotar} />
      </div>
      {faltan.length > 0 && <div className="papeleta-faltan"><span>Falta{faltan.length === 1 ? "" : "n"} {faltan.length}</span>{faltan.map(m => <Miembro key={m} m={m} />)}</div>}
    </>
  );
}
