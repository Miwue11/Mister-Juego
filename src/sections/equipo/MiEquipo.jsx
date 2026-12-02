// Pantalla de tu equipo: cifras, avisos, cesiones y ofertas, la alineación y tus pujas.
// En portátil y escritorio va a dos columnas: alineación a la izquierda, el resto a la derecha.
import { useState } from "react";
import { Card } from "../../components/Card.jsx";
import { BarraSaldo, Dato, Jugador, M } from "../../components/ui.jsx";
import { useAccion } from "../../hooks/useAccion.js";
import { formatMillions } from "../../lib/format.js";
import { HojaCambio } from "../jornada/HojaCambio.jsx";
import { Alineacion } from "./Alineacion.jsx";
import { AvisosEquipo } from "./AvisosEquipo.jsx";
import { Cesion } from "./Cesion.jsx";
import { ElegirTitular } from "./ElegirTitular.jsx";
import { HojaIntercambio } from "./HojaIntercambio.jsx";
import { HojaJugador } from "./HojaJugador.jsx";
import { OfertasEquipo } from "./OfertasEquipo.jsx";
import { useAlineacion } from "./useAlineacion.js";

// Junta las piezas del equipo y las hojas que se abren desde él.
export function MiEquipo({ j, goTo }) {
  const run = useAccion();
  const ed = useAlineacion(j);
  const { plantilla, porId, al, need, guardada } = ed;
  const cesiones = j.cesiones.filter(c => c.estado === "pendiente" && (c.a === j.me || c.de === j.me));
  const [sel, setSel] = useState(null);        // jugador abierto en la ficha
  const [cambio, setCambio] = useState(null);  // jugador tocado para cambiarlo por otro de su puesto
  const [elegir, setElegir] = useState(null);  // puesto del hueco que se está llenando
  const [comodin, setComodin] = useState(false);

  const enVenta = new Set((j.mercado?.items || []).filter(i => i.vendedor === j.me).map(i => i.id));
  // Con la jornada en juego manda la alineación fijada por el árbitro.
  const enJuego = j.jornadaJuego?.alineaciones && !j.jornadaJuego.cerrada;
  const fija = enJuego ? j.jornadaJuego.alineaciones[j.me] : null;
  // Tocar un jugador: con la alineación editable, cambios de su puesto; bloqueada, su ficha.
  const tocar = id => (fija || porId[id]?.cedidoA ? setSel(id) : setCambio(id));
  const guardar = () => run(() => j.acc.guardarAlineacion(j.me, al, plantilla), "Alineación guardada", null, () => j.acc.guardarAlineacion(j.me, guardada, plantilla));

  return (
    <>
      <div className="datos">
        <Dato k="Saldo" v={formatMillions(j.miEquipo.saldo)} cls={j.miEquipo.saldo < 0 ? "bad" : ""} />
        <Dato k="Valor" v={formatMillions(j.valorPlantilla(j.me))} />
        <Dato k="Jugadores" v={`${plantilla.filter(p => !p.cedidoPor).length}/${j.config.maxPlantilla}`} />
      </div>
      <AvisosEquipo j={j} al={al} plantilla={plantilla} porId={porId} need={need} fija={fija} onCambiar={setSel} goTo={goTo} />

      <div className="equipo-cols">
        <Alineacion j={j} ed={ed} fija={fija} enVenta={enVenta} onJugador={tocar} onHueco={setElegir} onComodin={() => setComodin(true)} onGuardar={guardar} />
        <div>
          {cesiones.map(c => <Cesion key={c.id} c={c} j={j} run={run} />)}
          <OfertasEquipo j={j} run={run} />
          {j.misPujas.length > 0 && (
            <Card title="Mis pujas">
              {j.misPujas.map(p => <Jugador key={p.playerId} p={{ ...j.porId[p.playerId], id: p.playerId }} right={<M v={p.cantidad} />} />)}
            </Card>
          )}
        </div>
      </div>

      {elegir && <ElegirTitular pos={elegir} plantilla={plantilla} rol={ed.rol} onElegir={id => { ed.acciones.titular(id); setElegir(null); }} onClose={() => setElegir(null)} />}
      {cambio && porId[cambio] && <HojaIntercambio j={j} p={porId[cambio]} ed={ed} onFicha={() => { setSel(cambio); setCambio(null); }} onClose={() => setCambio(null)} />}
      {sel && porId[sel] && <HojaJugador j={j} p={porId[sel]} al={al} need={need} enVenta={enVenta.has(sel)} acciones={ed.acciones} bloqueada={!!fija} onClose={() => setSel(null)} />}
      {comodin && fija && <HojaCambio j={j} al={fija} onClose={() => setComodin(false)} />}
      <BarraSaldo />
    </>
  );
}
