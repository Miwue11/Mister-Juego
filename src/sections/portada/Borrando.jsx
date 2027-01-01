// Liga que el admin ha borrado y el árbitro aún no ha eliminado: se dice, en vez de enseñar su sala de espera.
import { Hero } from "./Hero.jsx";

// Aviso y vuelta a la portada.
export function Borrando({ j }) {
  return (
    <div className="landing">
      <Hero titulo={j.liga.nombre} texto="Esta liga se está borrando. En unos minutos desaparece del todo." />
      <div className="btns center">
        <button type="button" className="btn" onClick={() => j.irAPortada(null)}>Mis ligas</button>
      </div>
    </div>
  );
}
