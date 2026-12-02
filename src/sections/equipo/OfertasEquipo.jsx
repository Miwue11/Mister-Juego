// Ofertas entre miembros por tus jugadores (o las tuyas por los de otros) que siguen pendientes.
import { Card } from "../../components/Card.jsx";
import { Jugador, M, Miembro } from "../../components/ui.jsx";
import { useColeccion } from "../../hooks/useColeccion.js";

// Ofertas pendientes: aceptar o rechazar las recibidas y retirar las tuyas.
export function OfertasEquipo({ j, run }) {
  const ofertas = useColeccion(`ligas/${j.codigo}/juegoOfertas`).filter(o => o.estado === "pendiente" && (o.a === j.me || o.de === j.me));
  if (!ofertas.length) return null;
  return (
    <Card title="Ofertas">
      {ofertas.map(o => (
        <div key={o.id}>
          <Jugador p={{ ...j.porId[o.playerId], id: o.playerId }} sub={<>{o.a === j.me ? "De" : "A"} <Miembro m={o.a === j.me ? o.de : o.a} /></>} right={<M v={o.cantidad} />} />
          <div className="btns" style={{ marginTop: 0, marginBottom: 8 }}>
            {o.a === j.me ? <>
              <button className="btn ok sm" onClick={() => run(() => j.acc.responderOferta(j.me, o, true, j), "Vendido")}>Aceptar</button>
              <button className="btn bad sm" onClick={() => run(() => j.acc.responderOferta(j.me, o, false, j), "Oferta rechazada")}>Rechazar</button>
            </> : <button className="btn ghost sm" onClick={() => run(() => j.acc.cancelarOferta(o.id), "Oferta retirada")}>Retirar</button>}
          </div>
        </div>
      ))}
    </Card>
  );
}
