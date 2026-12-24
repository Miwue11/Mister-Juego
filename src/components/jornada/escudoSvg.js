// El escudo de la app (el mismo componente de React) como texto SVG, para dibujarlo en la imagen de la crónica.
import { createElement } from "react";
import { Escudo } from "../Escudo.jsx";

export async function escudoSvg() {
  const { renderToStaticMarkup } = await import("react-dom/server");
  return renderToStaticMarkup(createElement(Escudo, { t: 120, titulo: "" })).replace("<svg", '<svg xmlns="http://www.w3.org/2000/svg"');
}
