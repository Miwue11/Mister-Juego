// Liga que ya no se puede usar porque el árbitro aún no ha hecho lo pedido (borrarla o sacarte de ella):
// se dice, en vez de enseñar la sala de espera o dejar seguir jugando.
import { Hero } from "./Hero.jsx";

// Aviso y vuelta a la portada.
export function Despedida({ j, texto }) {
  return (
    <div className="landing">
      <Hero titulo={j.liga.nombre} texto={texto} />
      <div className="btns center">
        <button type="button" className="btn" onClick={() => j.irAPortada(null)}>Mis ligas</button>
      </div>
    </div>
  );
}
