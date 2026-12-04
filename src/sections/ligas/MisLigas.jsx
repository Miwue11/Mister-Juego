// Mis ligas: todas las ligas en las que juegas desde este móvil, para ir cambiando entre ellas.
import { Card } from "../../components/Card.jsx";
import { useJuego } from "../../state/JuegoProvider.jsx";
import { ListaLigas } from "../../components/ListaLigas.jsx";

// Sección del menú: cambiar de liga sin salir de la app, o apuntarte a otra.
export function MisLigas() {
  const j = useJuego();
  return (
    <>
      <Card title="Mis ligas">
        <ListaLigas j={j} alElegir={c => { window.scrollTo(0, 0); j.cambiarLiga(c); }} />
      </Card>
      <div className="entrada">
        <button className="entrada-btn crear" onClick={() => j.irAPortada("crear")}><b>Crear otra liga</b><small>Te damos un código para invitar</small></button>
        <button className="entrada-btn" onClick={() => j.irAPortada("unirse")}><b>Unirme a otra</b><small>Con el código o enlace de un amigo</small></button>
      </div>
    </>
  );
}
