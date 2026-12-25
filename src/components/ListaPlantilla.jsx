// Plantilla completa en lista, titulares incluidos, cada jugador con su papel (titular, banquillo, no convocado).
// Va bajo el campo para ver y gestionar a todos desde un solo sitio. `fila(p, papel)` pinta cada jugador.
import { MAX_BANQUILLO } from "../../shared/reglas.js";

export function ListaPlantilla({ pl, titulares, banquillo, conSuplentes = true, fila }) {
  const papelDe = id => (titulares.includes(id) ? "titular" : banquillo.includes(id) ? "banquillo" : "fuera");
  return (
    <>
      <h3><span>Plantilla</span><span>{pl.length}{conSuplentes ? ` · banquillo ${banquillo.length}/${MAX_BANQUILLO}` : ""}</span></h3>
      {!conSuplentes && <p className="note">Sin suplentes automáticos: solo puntúa el once.</p>}
      {pl.map(p => fila(p, papelDe(p.id)))}
    </>
  );
}
