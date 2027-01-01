// Tarjeta de una cesión pendiente: la que te ofrecen (aceptar o rechazar) o la que has ofrecido tú.
import { Card } from "../../components/Card.jsx";
import { Jugador, M, Miembro } from "../../components/ui.jsx";
import { BotonUnaVez } from "../../components/BotonUnaVez.jsx";

// Cesión pendiente con sus botones.
export function Cesion({ c, j, run }) {
  const p = { ...j.porId[c.playerId], id: c.playerId };
  const mia = c.a === j.me;
  return (
    <Card title={mia ? "Te ofrecen una cesión" : "Cesión ofrecida"}>
      <Jugador p={p} sub={<><Miembro m={mia ? c.de : c.a} /> {c.dias} días</>} right={<M v={c.precio} />} />
      {!mia && <div className="btns">
        <BotonUnaVez className="btn rechaza sm" onClick={() => run(() => j.acc.cancelarCesion(c), "Cesión retirada")}>Retirar</BotonUnaVez>
      </div>}
      {mia && <div className="btns">
        <BotonUnaVez className="btn confirma" onClick={() => run(() => j.acc.responderCesion(j.me, c, true, j), "Cesión aceptada")}>Aceptar</BotonUnaVez>
        <BotonUnaVez className="btn rechaza" onClick={() => run(() => j.acc.responderCesion(j.me, c, false, j), "Cesión rechazada")}>Rechazar</BotonUnaVez>
      </div>}
    </Card>
  );
}
