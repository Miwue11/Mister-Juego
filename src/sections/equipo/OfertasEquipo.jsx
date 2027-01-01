// Ofertas entre miembros por tus jugadores (o las tuyas por los de otros) sin completar.
// Salen del estado común (j.ofertas): no abre otra escucha de la base de datos.
// Aceptada = «acordada»: el traspaso se hace en el cierre del mercado; hasta entonces quien la recibió puede
// echarse atrás, pero quien la hizo ya no puede retirarla.
import { Card } from "../../components/Card.jsx";
import { Jugador, M, Miembro } from "../../components/ui.jsx";
import { ventaYaAceptada } from "../../../shared/reglas.js";
import { BotonUnaVez } from "../../components/BotonUnaVez.jsx";

// Botones de una oferta según quién eres y en qué estado está.
function Botones({ o, j, run }) {
  const recibida = o.a === j.me;
  if (o.estado === "acordada") return recibida
    ? <BotonUnaVez className="btn rechaza sm" onClick={() => run(() => j.acc.desacordarOferta(j.me, o, j), "Ya no la aceptas: vuelve a estar pendiente")}>Echarme atrás</BotonUnaVez>
    : <span className="note">No se puede retirar: ya la ha aceptado.</span>;
  const otra = recibida && ventaYaAceptada(j.me, o.playerId, j.mercado?.items, j.ofertas, o.id);
  return recibida ? <>
    {otra ? <span className="note">Ya has aceptado otra por él.</span> : <BotonUnaVez className="btn confirma sm" onClick={() => run(() => j.acc.responderOferta(j.me, o, true, j), "Aceptada: se completa en el cierre del mercado")}>Aceptar</BotonUnaVez>}
    <BotonUnaVez className="btn rechaza sm" onClick={() => run(() => j.acc.responderOferta(j.me, o, false, j), "Oferta rechazada")}>Rechazar</BotonUnaVez>
  </> : <BotonUnaVez className="btn rechaza sm" onClick={() => run(() => j.acc.cancelarOferta(o.id), "Oferta retirada")}>Retirar</BotonUnaVez>;
}

// Ofertas pendientes y aceptadas (a la espera del cierre).
export function OfertasEquipo({ j, run }) {
  const ofertas = j.ofertas.filter(o => (o.estado === "pendiente" || o.estado === "acordada") && (o.a === j.me || o.de === j.me));
  if (!ofertas.length) return null;
  const cierre = j.mercado?.cierre ? `a las ${new Date(j.mercado.cierre).toLocaleTimeString("es-ES", { timeZone: "Europe/Madrid", hour: "numeric", minute: "2-digit" })}` : "al cierre";
  return (
    <Card title="Ofertas">
      {ofertas.map(o => (
        <div key={o.id}>
          <Jugador p={{ ...j.porId[o.playerId], id: o.playerId }}
            sub={<>{o.a === j.me ? "De" : "A"} <Miembro m={o.a === j.me ? o.de : o.a} />{o.estado === "acordada" && <span className="tag v">Aceptada, se completa {cierre}</span>}</>}
            right={<M v={o.cantidad} />} />
          <div className="btns" style={{ marginTop: 0, marginBottom: 8 }}><Botones o={o} j={j} run={run} /></div>
        </div>
      ))}
    </Card>
  );
}
