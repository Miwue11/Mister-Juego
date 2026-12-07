// Botón «?» de la cabecera: explica en dos frases la pantalla en la que estás.
import { useState } from "react";
import { verTutorialOtraVez } from "./Tutorial.jsx";
import { Hoja } from "./ui.jsx";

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
