// Pestaña «Yo» de Liga: perfil, PIN, avisos, tema y salir de la liga.
import { Card } from "../../components/Card.jsx";
import { AbandonarLiga } from "../../components/AbandonarLiga.jsx";
import { Avisos } from "../../components/liga/Avisos.jsx";
import { TuPerfil } from "./TuPerfil.jsx";
import { TuPin } from "./TuPin.jsx";
import { Tema } from "./Tema.jsx";

export function PestanaYo({ j }) {
  return (
    <>
      {j.me && <TuPerfil j={j} />}
      <TuPin j={j} />
      <Avisos j={j} />
      <Card title="Tema">
        <Tema />
      </Card>
      {j.me && <AbandonarLiga j={j} />}
    </>
  );
}
