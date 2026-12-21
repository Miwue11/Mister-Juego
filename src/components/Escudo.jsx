// Escudo de La Liguilla (DESIGN.md, sección 4): la torre de focos en L. El poste del foco y la línea del
// suelo forman la L, con el balón en la esquina, sobre franjas de césped y una veta de cobre. Formas
// grandes para que se lea también pequeño. Solo SVG, sin imágenes.
import { useId } from "react";

const SILUETA = "M10 14 60 4l50 10v56c0 34-26 52-50 58C36 122 10 104 10 70z";
const TIZA = "#f2ead6", VERDE = "#22472a", FRANJA = "#2a5432", HONDO = "#183420", COBRE = "#e38a45", CARBON = "#1a1008";

// Las seis lámparas de la cabeza del foco, en dos filas de tres.
function Lamparas() {
  return <g fill={VERDE}>{[20, 27].flatMap(y => [29, 40, 51].map(x => <rect key={`${x}-${y}`} x={x} y={y} width="6" height="5" />))}</g>;
}

// La L: poste y suelo en tiza, con la cabeza del foco arriba.
function TorreL() {
  return (
    <g fill={TIZA}>
      <rect x="38" y="22" width="10" height="80" />
      <rect x="38" y="92" width="58" height="10" />
      <rect x="26" y="16" width="34" height="20" rx="2" />
      <Lamparas />
    </g>
  );
}

// Balón en la esquina de la L, con el pentágono central.
function Balon() {
  return (
    <>
      <circle cx="78" cy="76" r="15" fill={TIZA} />
      <path d="M78 69.7l6 4.4-2.3 7.2h-7.4l-2.3-7.2z" fill={CARBON} />
    </>
  );
}

// Fondo recortado al escudo: franjas de césped, veta de cobre y pie oscuro.
function Campo({ clip }) {
  return (
    <g clipPath={`url(#${clip})`}>
      <rect width="120" height="132" fill={VERDE} />
      <rect x="50" width="20" height="132" fill={FRANJA} />
      <rect x="90" width="20" height="132" fill={FRANJA} />
      <rect y="104" width="120" height="8" fill={COBRE} />
      <rect y="112" width="120" height="20" fill={HONDO} />
    </g>
  );
}

// El escudo entero; t = ancho en px.
export function Escudo({ t = 48, className = "", titulo = "La Liguilla" }) {
  const clip = useId().replace(/:/g, "");
  return (
    <svg className={`escudo ${className}`} width={t} height={Math.round(t * 1.1)} viewBox="0 0 120 132" role={titulo ? "img" : undefined} aria-label={titulo || undefined} aria-hidden={titulo ? undefined : "true"}>
      <defs><clipPath id={clip}><path d={SILUETA} /></clipPath></defs>
      <Campo clip={clip} />
      <TorreL />
      <Balon />
      <path d={SILUETA} fill="none" stroke={TIZA} strokeWidth="5" />
    </svg>
  );
}
