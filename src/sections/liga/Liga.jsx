// Sección «Liga»: tu liga, tu perfil (foto), tus movimientos de dinero, avisos, opciones, reglas, tema y zona de peligro.
import { TuPerfil } from "./TuPerfil.jsx";
import { Card } from "../../components/Card.jsx";
import { formatWhen } from "../../lib/format.js";
import { useJuego } from "../../state/JuegoProvider.jsx";
import { BorrarLiga } from "../../components/BorrarLiga.jsx";
import { AbandonarLiga } from "../../components/AbandonarLiga.jsx";
import { OpcionesLiga } from "../../components/liga/Opciones.jsx";
import { Avisos } from "../../components/liga/Avisos.jsx";
import { TuPin } from "./TuPin.jsx";
import { TuLiga } from "./TuLiga.jsx";
import { Movimientos } from "./Movimientos.jsx";
import { Reglas } from "./Reglas.jsx";
import { CerrarLiga } from "./CerrarLiga.jsx";
import { Tema } from "./Tema.jsx";

// Todas las tarjetas de la sección Liga (las de admin solo para el admin).
export function Liga({ goTo }) {
  const j = useJuego();
  return (
    <>
      <TuLiga j={j} goTo={goTo} />
      {j.me && <TuPerfil j={j} />}
      <Movimientos j={j} />
      <TuPin j={j} />
      <Avisos j={j} />
      {j.esAdmin && <OpcionesLiga j={j} />}
      <Reglas j={j} />
      <Card title="Tema">
        <Tema />
      </Card>
      {j.esAdmin && <CerrarLiga j={j} />}
      {j.me && <AbandonarLiga j={j} />}
      {j.esAdmin && <BorrarLiga j={j} />}
      <p className="note">
        Árbitro: {j.arbitro?.ultimaRevision ? `revisado ${formatWhen(j.arbitro.ultimaRevision)}` : "aún sin revisar"}
      </p>
    </>
  );
}
