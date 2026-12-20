// Botón «?» de la cabecera: explica en dos frases la pantalla en la que estás.
import { useState } from "react";
import { verTutorialOtraVez } from "./Tutorial.jsx";
import { Hoja } from "./ui.jsx";

const TEXTOS = {
  inicio: ["Inicio", "Lo último de la liga: mercado, fichajes, cláusulas y fin de jornada.", "Toca la flecha de un fichaje para ver cuánto pujó cada uno."],
  mercado: ["Mercado", "Toca un jugador para pujar. Gana la puja más alta a las 17:00. Si no ganas, no pagas.", "Arriba, las ofertas por tus jugadores. Abajo, tu dinero."],
  equipo: ["Tu equipo", "Toca un hueco para poner un jugador. Cada hueco vacío resta 4 puntos.", "Punto verde: jugó la última jornada. Ámbar: no jugó. Cruz roja: lesionado. «?» amarillo: en duda."],
  tabla: ["Clasificación", "La general y la de cada jornada. Toca a alguien para ver su equipo.", "Desde Jornada ves los partidos y los puntos de cada jugador."],
  jornada: ["Jornada", "Los puntos de todos en directo. Al acabar, los primeros ganan dinero.", "El comodín cambia un jugador con la jornada empezada, una vez por temporada."],
  jugadores: ["Jugadores", "Todos los jugadores de LaLiga. Busca por nombre y toca uno para ver puntos y valor.", "Si es de otro de la liga, puedes ofertar o pagar su cláusula."],
  muro: ["Tablón", "Fichajes, ventas, clausulazos y resumen de cada jornada.", "En un fichaje, toca «ver las de los demás» para ver cuánto pujó cada uno."],
  votos: ["Votos", "Alguien propone un cambio de regla y se vota. Sale con más de la mitad a favor.", null],
  liga: ["Liga", "Tu dinero, los avisos al móvil y las reglas.", "Si eres admin, aquí cambias las opciones."]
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
