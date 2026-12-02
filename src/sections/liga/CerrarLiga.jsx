// Cerrar la liga (solo el admin): vuelve a la sala de espera con el mismo código y jugadores.
import { useState } from "react";
import { Card } from "../../components/Card.jsx";
import { useAccion } from "../../hooks/useAccion.js";
import { cerrarLiga } from "../../services/ligas.js";
import { Liga } from "./Liga.jsx";

// Cierra la liga y vuelve a la portada; al pulsar «Jugar» otra vez se empieza de cero.
export function CerrarLiga({ j }) {
  const run = useAccion();
  const [paso, setPaso] = useState(0);
  const cerrar = () => run(() => cerrarLiga(j.codigo, j.me), "Liga cerrada");
  return (
    <Card title="Cerrar liga" className="zona-peligro">
      <p className="note">Vuelve a la sala de espera con el mismo código y los mismos jugadores. Al pulsar «Volver a empezar» se borra todo (equipos, dinero, fichajes).</p>
      <div className="btns">
        {paso === 0 && <button className="btn bad" onClick={() => setPaso(1)}>Cerrar liga</button>}
        {paso === 1 && <><button className="btn bad" onClick={cerrar}>Sí, cerrarla</button><button className="btn ghost" onClick={() => setPaso(0)}>Cancelar</button></>}
      </div>
    </Card>
  );
}
