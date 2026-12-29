// Tarjeta de la liga: nombre, código, miembros, invitar, cambiar de liga y salir.
import { VerEquipo } from "../../components/VerEquipo.jsx";
import { Card } from "../../components/Card.jsx";
import { useAccion } from "../../hooks/useAccion.js";
import { displayName } from "../../lib/format.js";
import { memberStyle } from "../../lib/members.js";
import { Invitar } from "../../components/Invitar.jsx";
import { useToast } from "../../state/ToastProvider.jsx";
import { salirLiga } from "../../services/ligas.js";

// Tu liga: nombre, código para invitar, jugadores y cambiar o salir.
export function TuLiga({ j, goTo }) {
  const run = useAccion();
  const toast = useToast();
  return (
    <Card title={j.liga.nombre}>
      <div className="row"><span className="sub">Código</span><b className="codigo-mini">{j.codigo}</b></div>
      <div className="miembros">{j.miembros.map(m => <VerEquipo key={m} m={m} className="miembro" style={memberStyle(m)}><i />{displayName(m)}{m === j.me && <small> (tú)</small>}</VerEquipo>)}</div>
      <Invitar j={j} />
      <div className="btns">
        <button className="btn ghost" onClick={() => (goTo ? goTo("ligas") : j.irAPortada(null))}>Cambiar de liga</button>
        <button className="btn ghost" onClick={() => run(() => salirLiga(j.uid, j.codigo, j.me), "Has salido de la liga", () => j.cambiarLiga(null))}>Salir</button>
      </div>
    </Card>
  );
}
