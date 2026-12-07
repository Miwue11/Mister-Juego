// Tutorial corto la primera vez (avanza al tocar, se puede saltar) y las marcas de si ya se vio.
import { Icono } from "./Iconos.jsx";
import { useState } from "react";

const CLAVE = "cantalTutorial";

const PASOS = [
  ["balon", "Tu equipo", "En «Equipo» eliges 11 titulares. Se guarda de una jornada a otra: si no tocas nada, juega el mismo once."],
  ["carrito", "El mercado", "Cada día cierra a las 17:00. Pujas sin que nadie vea tu puja y se lo lleva la más alta. Si no ganas, no pagas."],
  ["cartera", "Tu dinero", "Abajo ves tu saldo, cómo quedará si ganas tus pujas y lo máximo que puedes pujar. En rojo es que estás en negativo."],
  ["trofeo", "Las jornadas", "Tus jugadores suman los puntos que les da Mister. Los mejores de cada jornada ganan dinero para fichar."],
  ["campana", "Avisos", "Activa los avisos en el menú ☰ de arriba a la izquierda → Liga. Ahí también están el Tablón y las votaciones. Te avisamos antes de cada jornada, si tienes un lesionado y de las ofertas."]
];

// ¿Ya vio el tutorial en este móvil?
export const tutorialVisto = () => { try { return localStorage.getItem(CLAVE) === "1"; } catch { return true; } };
// Borra la marca para que el tutorial vuelva a salir.
export const verTutorialOtraVez = () => { try { localStorage.removeItem(CLAVE); } catch { /* sin almacenamiento */ } };

// Tutorial de bienvenida: unas pocas pantallas que se pasan con Siguiente.
export function Tutorial({ onFin }) {
  const [i, setI] = useState(0);
  const fin = () => { try { localStorage.setItem(CLAVE, "1"); } catch { /* sin almacenamiento */ } onFin(); };
  const [icono, titulo, texto] = PASOS[i];
  const ultimo = i === PASOS.length - 1;
  return (
    <div className="tuto-bg" role="dialog" aria-modal="true" aria-label="Cómo se juega">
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
