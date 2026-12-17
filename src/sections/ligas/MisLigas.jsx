// Mis ligas: todas las ligas en las que juegas desde este móvil, para ir cambiando entre ellas.
import { Card } from "../../components/Card.jsx";
import { useJuego } from "../../state/JuegoProvider.jsx";
import { ListaLigas } from "../../components/ListaLigas.jsx";
import { BotonEntrada } from "../../components/BotonEntrada.jsx";

// Sección del menú: cambiar de liga sin salir de la app, o apuntarte a otra.
export function MisLigas() {
  const j = useJuego();
  return (
    <>
      <Card title="Mis ligas">
        <ListaLigas j={j} alElegir={c => { window.scrollTo(0, 0); j.cambiarLiga(c); }} />
      </Card>
      <div className="entrada">
        <BotonEntrada principal titulo="Crear otra liga" texto="Te damos un código para invitar" icono="trofeo" onClick={() => j.irAPortada("crear")} />
        <BotonEntrada titulo="Unirme a otra" texto="Con el código o enlace de un amigo" icono="billete" onClick={() => j.irAPortada("unirse")} />
      </div>
    </>
  );
}
