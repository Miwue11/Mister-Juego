// Acciones de los jugadores. Cada una es una transacción y deja su movimiento de dinero apuntado.
// Van atadas a una liga: accionesDe(código) devuelve las acciones de esa liga, con todas sus rutas
// dentro de ligas/{código}/… Así una acción que tarda no puede acabar escribiendo en otra liga si
// mientras tanto cambias de liga. Cada grupo de acciones vive en su archivo de esta carpeta.
import { contextoLiga } from "./contexto.js";
import { accionesEmpezar } from "./empezar.js";
import { accionesMercado } from "./mercado.js";
import { accionesClausulas } from "./clausulas.js";
import { accionesAlineacion } from "./alineacion.js";
import { accionesCesiones } from "./cesiones.js";
import { accionesOfertas } from "./ofertas.js";
import { accionesVotaciones } from "./votaciones.js";
import { accionesPerfil } from "./perfil.js";
import { accionesFavoritos } from "./favoritos.js";

// Todas las acciones de la liga en un solo objeto.
export function accionesDe(codigo) {
  const c = contextoLiga(codigo);
  return {
    ...accionesEmpezar(c),
    ...accionesMercado(c),
    ...accionesClausulas(c),
    ...accionesAlineacion(c),
    ...accionesCesiones(c),
    ...accionesOfertas(c),
    ...accionesVotaciones(c),
    ...accionesPerfil(c),
    ...accionesFavoritos(c),
  };
}
