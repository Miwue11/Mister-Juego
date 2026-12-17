// Sección «Liga»: pestañas Yo (perfil, PIN, avisos, tema), Liga (la liga, movimientos, reglas) y Admin (opciones y zona peligrosa).
import { useState } from "react";
import { Segmented } from "../../components/Segmented.jsx";
import { formatWhen } from "../../lib/format.js";
import { useJuego } from "../../state/JuegoProvider.jsx";
import { PestanaYo } from "./PestanaYo.jsx";
import { PestanaLiga } from "./PestanaLiga.jsx";
import { PestanaAdmin } from "./PestanaAdmin.jsx";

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
