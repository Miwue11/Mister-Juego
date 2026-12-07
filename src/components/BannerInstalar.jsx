// Aviso grande de la portada para instalar la app, con el nombre del aparato. No sale si ya está instalada.
import { BotonInstalar } from "./BotonInstalar.jsx";
import { aparato } from "./Instalar.jsx";
import { Icono } from "./Iconos.jsx";

const DONDE = { android: "en tu Android", iphone: "en tu iPhone", pc: "en este ordenador" };

// Botón a todo lo ancho que abre los pasos de instalación.
export function BannerInstalar() {
  return (
    <BotonInstalar className="inst-banner">
      <Icono n="descarga" t={26} />
      <span><b>Instala La Liguilla {DONDE[aparato()]}</b><small>Ábrela desde el icono, a pantalla completa y con avisos.</small></span>
      <em>Instalar</em>
    </BotonInstalar>
  );
}
