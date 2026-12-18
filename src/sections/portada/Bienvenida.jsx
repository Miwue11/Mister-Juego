// Sin liga abierta: crear una liga nueva, unirse con un código o una invitación, o volver a una de tus ligas.
// Este componente solo guarda el estado del formulario y decide qué pantalla mostrar; cada pantalla va
// en su archivo (Entrada, FormCrear, FormUnirse) y la invitación y la vista previa en usePreviaLiga.
import { useState } from "react";
import { useAccion } from "../../hooks/useAccion.js";
import { crearLiga, normalizarCodigo, unirseLiga } from "../../services/ligas.js";
import { Hero } from "./Hero.jsx";
import { Entrada } from "./Entrada.jsx";
import { FormCrear } from "./FormCrear.jsx";
import { FormUnirse } from "./FormUnirse.jsx";
import { useInvitacion, usePreviaLiga } from "./usePreviaLiga.js";

// Nombre recordado en este móvil para no escribirlo cada vez.
const nombreGuardado = () => { try { return localStorage.getItem("miNombre") || ""; } catch { return ""; } };
const recordar = n => { try { localStorage.setItem("miNombre", n); } catch { /* nada */ } };

export function Bienvenida({ j }) {
  const run = useAccion();
  const params = new URLSearchParams(window.location.search);
  const invit = normalizarCodigo(params.get("unirse"));
  const ficha = params.get("i");
  const [porEnlace, setPorEnlace] = useState(!!ficha);
  const [modo, setModo] = useState(invit || ficha ? "unirse" : j.portada || null);
  const [nombreLiga, setNombreLiga] = useState("");
  const [nombre, setNombre] = useState(nombreGuardado);
  const [codigo, setCodigo] = useState(invit || "");
  const [pin, setPin] = useState("");
  const [previa, setPrevia] = usePreviaLiga(codigo);
  useInvitacion(ficha, setCodigo, () => { setPorEnlace(false); setPrevia(false); });

  const entrar = c => { if (window.location.search) window.history.replaceState(window.history.state, "", window.location.pathname); j.cambiarLiga(c); };
  const crear = () => run(async () => { recordar(nombre); return crearLiga(j.uid, nombreLiga, nombre, pin); }, "Liga creada", c => entrar(c));
  const unirse = () => run(async () => { recordar(nombre); return unirseLiga(j.uid, codigo, nombre, pin); }, "Dentro de la liga", r => { setPin(""); entrar(r.codigo); });
  const campos = { nombre, setNombre, pin, setPin };

  return (
    <div className="landing">
      <Hero titulo="Vuestra liga, vuestras reglas" texto="Pujas, clausulazos y puntos de cronistas y SofaScore, con las reglas que elijáis." />
      {!modo && <Entrada j={j} setModo={setModo} entrar={entrar} />}
      {modo === "crear" && <FormCrear {...campos} nombreLiga={nombreLiga} setNombreLiga={setNombreLiga} crear={crear} volver={() => setModo(null)} />}
      {modo === "unirse" && <FormUnirse {...campos} codigo={codigo} setCodigo={setCodigo} porEnlace={porEnlace} invit={invit} ficha={ficha} previa={previa}
        unirse={unirse} volver={() => { setModo(null); setPorEnlace(false); }} />}
    </div>
  );
}
