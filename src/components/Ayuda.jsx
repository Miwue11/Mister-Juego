// Ayudas para el que entra poco: un tutorial corto la primera vez (avanza al tocar, se puede saltar)
// y un botón «?» en la cabecera que explica en dos frases la pantalla en la que estás.
import { Icono } from "./Iconos.jsx";
import { useState } from "react";
import { Hoja } from "./ui.jsx";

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

const TEXTOS = {
  inicio: ["Inicio", "Lo último de la liga: jugadores nuevos en el mercado, fichajes, cláusulas y el final de cada jornada.", "Toca la flecha de un fichaje para ver cuánto pujó cada uno."],
  mercado: ["Mercado", "Toca un jugador para pujar. La puja es secreta y gana la más alta al cierre de las 17:00. Si no ganas, no pierdes el dinero.", "Arriba ves las ofertas que te hacen por tus jugadores en venta; abajo, tu dinero."],
  equipo: ["Tu equipo", "Toca un hueco del campo para poner un jugador. Cada hueco vacío resta 4 puntos, así que llena los 11.", "El punto de color de cada jugador: verde jugó la última jornada, ámbar no jugó, rojo está lesionado."],
  tabla: ["Clasificación", "La general de la temporada y la de cada jornada. Toca a alguien para ver su equipo.", "Desde la vista Jornada entras a los partidos y a los puntos de cada jugador."],
  jornada: ["Jornada", "Aquí ves los puntos de todos en directo. Al acabar la jornada, los primeros ganan dinero.", "El comodín te deja cambiar un jugador con la jornada empezada, una sola vez en toda la temporada."],
  jugadores: ["Jugadores", "Todos los jugadores de LaLiga. Busca por nombre y toca uno para ver sus puntos y su valor.", "Si es de otro jugador de la liga, puedes hacerle una oferta o pagar su cláusula."],
  muro: ["Tablón", "Todo lo que pasa en la liga: fichajes, ventas, clausulazos y el resumen de cada jornada.", "En los fichajes, toca «ver las de los demás» para ver cuánto pujó cada uno."],
  votos: ["Votos", "Para cambiar una regla, alguien la propone y se vota. Sale si vota a favor más de la mitad.", null],
  liga: ["Liga", "Tus movimientos de dinero, los avisos al móvil y las reglas de la liga.", "Si eres admin, aquí cambias las opciones de la liga."]
};

// Botón «?» de la cabecera: abre la ayuda de la sección en la que estás.
export function BotonAyuda({ tab }) {
  const [abierta, setAbierta] = useState(false);
  const t = TEXTOS[tab];
  if (!t) return null;
  return (
    <>
      <button className="btn-ayuda" aria-label={`Ayuda: ${t[0]}`} onClick={() => setAbierta(true)}>?</button>
      {abierta && (
        <Hoja title={t[0]} onClose={() => setAbierta(false)}>
          <p className="ayuda-p">{t[1]}</p>
          {t[2] && <p className="ayuda-p">{t[2]}</p>}
          <div className="btns"><button className="btn ghost" onClick={() => { verTutorialOtraVez(); window.location.reload(); }}>Ver el tutorial otra vez</button></div>
        </Hoja>
      )}
    </>
  );
}
