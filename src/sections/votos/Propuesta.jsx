// Una propuesta abierta: qué cambia, cuánto falta para que acabe y su papeleta.
import { Card } from "../../components/Card.jsx";
import { Cuenta } from "../../components/ui.jsx";
import { useAccion } from "../../hooks/useAccion.js";
import { displayName } from "../../lib/format.js";
import { OPCIONES, mayoria } from "../../../shared/reglas.js";
import { Papeleta } from "./Papeleta.jsx";
import { valorTxt } from "./valorTxt.js";

export function Propuesta({ p, j }) {
  const run = useAccion();
  const votar = j.me ? si => run(() => j.acc.votar(j.me, p.id, si), si ? "Votado sí" : "Votado no") : null;
  return (
    <Card>
      <div className="row"><h2>{p.titulo}</h2><span className="sub"><Cuenta hasta={p.plazo} /></span></div>
      {p.texto && <p className="note">{p.texto}</p>}
      {p.cambio && <p><span className="tag a">{OPCIONES[p.cambio.clave]?.label}: {valorTxt(p.cambio.clave, j.configRaw?.[p.cambio.clave])} → {valorTxt(p.cambio.clave, p.cambio.valor)}</span></p>}
      <p className="note">Se aprueba con {mayoria(j.miembros.length)}. De {displayName(p.autor)}</p>
      <Papeleta votos={p.votos || {}} miembros={j.miembros} me={j.me} onVotar={votar} />
    </Card>
  );
}
