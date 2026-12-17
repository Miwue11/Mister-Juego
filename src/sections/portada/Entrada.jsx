// Portada sin elegir nada: botones de crear liga y unirse, instalar la app, tus ligas y los puntos fuertes.
import { BannerInstalar } from "../../components/BannerInstalar.jsx";
import { BotonEntrada } from "../../components/BotonEntrada.jsx";
import { Icono } from "../../components/Iconos.jsx";
import { ListaLigas } from "../../components/ListaLigas.jsx";
import { PUNTOS } from "./Hero.jsx";

export function Entrada({ j, setModo, entrar }) {
  return (
    <>
      <div className="entrada">
        <BotonEntrada principal titulo="Crear liga" texto="Te damos un código para invitar" icono="trofeo" onClick={() => setModo("crear")} />
        <BotonEntrada titulo="Unirse" texto="Con el código de un amigo" icono="billete" onClick={() => setModo("unirse")} />
      </div>
      {(j.misLigas || []).length > 0 && (
        <div className="card">
          <h2>Mis ligas</h2>
          <ListaLigas j={j} alElegir={entrar} />
        </div>
      )}
      <div className="feat" aria-label="Cómo se juega">{PUNTOS.map(([ic, t, s]) => <div key={t}><span><Icono n={ic} /></span><b>{t}</b><small>{s}</small></div>)}</div>
      <BannerInstalar />
    </>
  );
}
