// Una línea con quién ganó la jornada; al tocarla se abre la crónica completa en una hoja, con su «Compartir».
import { useState } from "react";
import { Hoja } from "../hoja.jsx";
import { displayName } from "../../lib/format.js";
import { Cronica } from "./Cronica.jsx";

export function CronicaBreve({ j, c }) {
  const [abierta, setAbierta] = useState(false);
  return (
    <>
      <button type="button" className="cronica-breve" aria-haspopup="dialog" onClick={() => setAbierta(true)}>
        <span className="cronica-k">Crónica {c.numero}</span>
        <span>{c.ganador ? <>Gana <b>{displayName(c.ganador.m)}</b> con {String(c.ganador.pts).replace(".", ",")}</> : "Ver la crónica"}</span>
        <span aria-hidden="true">→</span>
      </button>
      {abierta && <Hoja title="Crónica" onClose={() => setAbierta(false)}><Cronica j={j} c={c} /></Hoja>}
    </>
  );
}
