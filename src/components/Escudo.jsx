// Escudo de La Liguilla (DESIGN.md, sección 4): franjas de césped, torre de focos con lluvia, balón y una
// veta de cobre. Formas grandes para que se lea también pequeño. Solo SVG, sin imágenes.
import { useId } from "react";

const SILUETA = "M10 14 60 4l50 10v56c0 34-26 52-50 58C36 122 10 104 10 70z";

// Las seis lámparas de la torre, en dos filas de tres.
function Lamparas() {
  const xs = [80, 87.5, 95];
  return <g fill="#22472a">{[23, 30].flatMap(y => xs.map(x => <rect key={`${x}-${y}`} x={x} y={y} width="5" height="5" />))}</g>;
}

// Torre de focos: poste, patas y cabeza con lámparas.
function Torre() {
  return (
    <>
      <path d="M90 88V36" stroke="#f2ead6" strokeWidth="4" />
      <path d="M84 88l6-20 6 20" stroke="#f2ead6" strokeWidth="3" fill="none" />
      <rect x="76" y="20" width="28" height="18" rx="2" fill="#f2ead6" />
      <Lamparas />
    </>
  );
}

// Balón con el pentágono central y sus costuras.
function Balon() {
  return (
    <>
      <circle cx="44" cy="62" r="17" fill="#f2ead6" />
      <path d="M44 54.5l7 5-2.7 8.3h-8.6L37 59.5z" fill="#1a1008" />
      <path d="M44 45v9.5M51 59.5l9-3M48.3 67.8l5.5 7.5M39.7 67.8l-5.5 7.5M37 59.5l-9-3" stroke="#1a1008" strokeWidth="2" />
    </>
  );
}

// Fondo recortado al escudo: césped, luz del foco, lluvia y veta de cobre.
function Campo({ clip }) {
  return (
    <g clipPath={`url(#${clip})`}>
      <rect width="120" height="132" fill="#22472a" />
      <rect x="30" width="20" height="132" fill="#2a5432" />
      <rect x="70" width="20" height="132" fill="#2a5432" />
      <path d="M90 30 40 92h100z" fill="#f2ead6" fillOpacity=".12" />
      <path d="M28 20 20 46M44 16l-8 26M20 60l-6 18M100 52l-6 20" stroke="#f2ead6" strokeOpacity=".35" strokeWidth="2" />
      <rect y="88" width="120" height="14" fill="#e38a45" />
      <rect y="102" width="120" height="30" fill="#183420" />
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
      <Torre />
      <Balon />
      <path d={SILUETA} fill="none" stroke="#f2ead6" strokeWidth="5" />
    </svg>
  );
}
