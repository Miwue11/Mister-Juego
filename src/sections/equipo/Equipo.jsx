// Sección «Equipo»: decide qué se ve según en qué punto estás (sin nombre, sin equipo, sorteando
// la plantilla o ya con equipo).
import { Card, Empty } from "../../components/Card.jsx";
import { useJuego } from "../../state/JuegoProvider.jsx";
import { MiEquipo } from "./MiEquipo.jsx";

// Qué enseñar en Equipo según tu situación en la liga.
export function Equipo({ goTo }) {
  const j = useJuego();
  if (!j.me) return <Empty>Vincúlate en <button className="btn ghost sm" onClick={() => goTo("liga")}>Liga</button></Empty>;
  if (!j.miEquipo?.inicio) return <Empty>Elige cómo empiezas en el aviso de arriba.</Empty>;
  if (j.miEquipo.pideAleatorio) return (
    <Card title="Sorteando tu plantilla">
      <p className="note">El árbitro sortea tus 15 jugadores en menos de un minuto. Te avisamos cuando estén.</p>
    </Card>
  );
  return <MiEquipo j={j} goTo={goTo} />;
}
