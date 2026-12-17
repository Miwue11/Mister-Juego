// Escudo de una sección (DESIGN.md, «Iconos y escudos»): silueta rellena con la banda de la sección,
// contorno de tiza y su icono en el color de la sección. Los colores salen de data-seccion (secciones.css).
import { I } from "../lib/navegacion.js";

const SILUETA = "M4 6 22 2l18 4v20c0 12-10 18-18 20C14 44 4 38 4 26z";

export function EscudoSeccion({ seccion, t = 36 }) {
  return (
    <svg className="escudo-sec" width={t} height={Math.round(t * 1.1)} viewBox="0 0 44 48" aria-hidden="true">
      <path d={SILUETA} fill="var(--sec-banda)" stroke="var(--tiza)" strokeWidth="2" />
      <g transform="translate(10 12)" fill="none" stroke="var(--sec-luz)" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
        <path d={I[seccion] || I.inicio} />
      </g>
    </svg>
  );
}
