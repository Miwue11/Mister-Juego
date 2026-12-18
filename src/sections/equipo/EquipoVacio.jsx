// Plantilla vacía: en vez de un campo con 11 huecos, una tarjeta que lleva al mercado a fichar.
import { Icono } from "../../components/Iconos.jsx";

export function EquipoVacio({ onMercado }) {
  return (
    <div className="card empty equipo-vacio">
      <Icono n="fichaje" t={28} />
      <b>Aún no tienes jugadores</b>
      <button className="btn ok cta" onClick={onMercado}>Ficha en el mercado</button>
    </div>
  );
}
