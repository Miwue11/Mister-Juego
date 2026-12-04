// Portada sin elegir nada: botones de crear liga y unirse, instalar la app, tus ligas y los puntos fuertes.
import { BotonInstalar } from "../../components/Instalar.jsx";
import { Icono } from "../../components/Iconos.jsx";
import { ListaLigas } from "../../components/ListaLigas.jsx";
import { PUNTOS } from "./Hero.jsx";

export function Entrada({ j, setModo, entrar }) {
  return (
    <>
      <div className="entrada">
        <button className="entrada-btn crear" onClick={() => setModo("crear")}><b>Crear liga</b><small>Te damos un código para invitar</small></button>
        <button className="entrada-btn" onClick={() => setModo("unirse")}><b>Unirse</b><small>Con el código de un amigo</small></button>
      </div>
      <div className="btns center"><BotonInstalar className="btn ghost sm inst-btn" /></div>
      {(j.misLigas || []).length > 0 && (
        <div className="card">
          <h2>Mis ligas</h2>
          <ListaLigas j={j} alElegir={entrar} />
        </div>
      )}
      <div className="feat">{PUNTOS.map(([ic, t, s]) => <div key={t}><span><Icono n={ic} /></span><b>{t}</b><small>{s}</small></div>)}</div>
    </>
  );
}
