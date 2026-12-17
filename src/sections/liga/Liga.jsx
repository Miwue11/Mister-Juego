// Sección «Liga»: pestañas Yo (perfil, PIN, avisos, tema), Liga (la liga, movimientos, reglas) y Admin (opciones y zona peligrosa).
import { useState } from "react";
import { Segmented } from "../../components/Segmented.jsx";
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

// Tarjetas de «Yo»: perfil, PIN, avisos, tema y salir de la liga.
function PestanaYo({ j }) {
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

// Tarjetas de «Liga»: la liga, tus movimientos de dinero y las reglas.
function PestanaLiga({ j, goTo }) {
  return (
    <>
      <TuLiga j={j} goTo={goTo} />
      <Movimientos j={j} />
      <Reglas j={j} />
    </>
  );
}

// Tarjetas de «Admin»: opciones y, aparte y al final, las acciones que no se pueden deshacer.
function PestanaAdmin({ j }) {
  return (
    <>
      <OpcionesLiga j={j} />
      <h2 className="zona-peligro">Zona peligrosa</h2>
      <CerrarLiga j={j} />
      <BorrarLiga j={j} />
    </>
  );
}

// Sección Liga en tres pestañas: Yo, Liga y Admin (solo para el admin). Sin vincular, empieza en «Liga».
export function Liga({ goTo }) {
  const j = useJuego();
  const [vista, setVista] = useState(j.me ? "yo" : "liga");
  const opciones = [{ value: "yo", label: "Yo" }, { value: "liga", label: "Liga" }, ...(j.esAdmin ? [{ value: "admin", label: "Admin" }] : [])];
  return (
    <>
      <Segmented options={opciones} value={vista} onChange={setVista} />
      {vista === "yo" && <PestanaYo j={j} />}
      {vista === "liga" && <PestanaLiga j={j} goTo={goTo} />}
      {vista === "admin" && j.esAdmin && <PestanaAdmin j={j} />}
      <p className="note">
        Árbitro: {j.arbitro?.ultimaRevision ? `revisado ${formatWhen(j.arbitro.ultimaRevision)}` : "aún sin revisar"}
      </p>
    </>
  );
}
