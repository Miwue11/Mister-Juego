// Tutorial corto la primera vez (avanza al tocar, se puede saltar) y las marcas de si ya se vio.
import { Icono } from "./Iconos.jsx";
import { useRef, useState } from "react";
import { useVentana } from "../hooks/useVentana.js";

const CLAVE = "cantalTutorial";

const PASOS = [
  ["balon", "Tu equipo", "En «Equipo» eliges tus 11 titulares. Si no tocas nada, repite el once."],
  ["carrito", "El mercado", "Cierra cada día a las 17:00. La puja es secreta y gana la más alta. Si no ganas, no pagas."],
  ["cartera", "Tu dinero", "Abajo ves tu saldo, cómo quedará si ganas y lo máximo que puedes pujar. En rojo estás en negativo."],
  ["trofeo", "Las jornadas", "Tus jugadores suman los puntos de Mister. Los mejores de cada jornada ganan dinero."],
  ["campana", "Avisos", "Actívalos en el menú de arriba a la izquierda, en Liga. Te avisamos antes de cada jornada, si tienes un lesionado y cuando te hacen una oferta."]
];

// ¿Ya vio el tutorial en este móvil?
export const tutorialVisto = () => { try { return localStorage.getItem(CLAVE) === "1"; } catch { return true; } };
// Borra la marca para que el tutorial vuelva a salir.
export const verTutorialOtraVez = () => { try { localStorage.removeItem(CLAVE); } catch { /* sin almacenamiento */ } };

// Tutorial de bienvenida: unas pocas pantallas que se pasan con Siguiente.
export function Tutorial({ onFin }) {
  const [i, setI] = useState(0);
  const fin = () => { try { localStorage.setItem(CLAVE, "1"); } catch { /* sin almacenamiento */ } onFin(); };
  const ventana = useRef(null);
  useVentana(ventana, fin);
  const [icono, titulo, texto] = PASOS[i];
  const ultimo = i === PASOS.length - 1;
  return (
    <div ref={ventana} tabIndex={-1} className="tuto-bg" role="dialog" aria-modal="true" aria-label="Cómo se juega">
      <div className="tuto">
        <div className="tuto-ic"><Icono n={icono} /></div>
        <h2>{titulo}</h2>
        <p>{texto}</p>
        <div className="tuto-puntos" aria-label={`Paso ${i + 1} de ${PASOS.length}`}>{PASOS.map((_, k) => <i key={k} className={k === i ? "on" : ""} />)}</div>
        <div className="btns center">
          {!ultimo && <button className="btn ghost" onClick={fin}>Saltar</button>}
          <button className="btn ok cta" onClick={() => (ultimo ? fin() : setI(i + 1))}>{ultimo ? "¡A jugar!" : "Siguiente"}</button>
        </div>
      </div>
    </div>
  );
}
