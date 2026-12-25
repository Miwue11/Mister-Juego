// Escudo de La Liguilla, «El foco mira»: la torre de focos en L gira hacia el balón y lo ilumina.
// Tres dibujos según el ancho: completo, reducido (cuatro lámparas) y mínimo (una). Solo SVG.
import { useId } from "react";

const SILUETA = "M10 14 60 4l50 10v56c0 34-26 52-50 58C36 122 10 104 10 70z";
const TIZA = "#f2ead6", VERDE = "#22472a", HAZ = "#2a5432", COBRE = "#e38a45", CARBON = "#1a1008";
const DESDE_COMPLETO = 56, DESDE_REDUCIDO = 24;

// Seis lámparas de la cabeza, en dos filas de tres.
const lamparas6 = () => [19, 32, 45].flatMap(x => [18, 29.5].map(y => <rect key={`${x}-${y}`} x={x} y={y} width="8" height="8.5" rx="1" fill={COBRE} />));
// Cuatro lámparas grandes para tamaños pequeños.
const lamparas4 = () => [18, 40].flatMap(x => [15.5, 30.5].map(y => <rect key={`${x}-${y}`} x={x} y={y} width="18" height="12" rx="1" fill={COBRE} />));

function Completo() {
  return (
    <g transform="translate(14 15) scale(.81)">
      <path d="M56 22 150 90 96 140 50 45z" fill={HAZ} />
      <path d="M24 40h15v51h63v16H24z" fill={TIZA} />
      <g transform="rotate(20 36 30)"><rect x="14" y="13" width="44" height="30" rx="5" fill={TIZA} />{lamparas6()}</g>
      <circle cx="72" cy="73" r="18" fill={TIZA} />
      <path transform="translate(72 73) scale(1.2)" d="M0 -6.3l6 4.4-2.3 7.2h-7.4l-2.3-7.2z" fill={CARBON} />
    </g>
  );
}

function Pequeno({ minimo }) {
  return (
    <g transform="translate(13.8 11.3) scale(.84)">
      <path d="M22 42h18v50h66v18H22z" fill={TIZA} />
      <g transform="rotate(20 38 30)">
        {minimo
          ? <><rect x="12" y="12" width="52" height="34" rx="6" fill={TIZA} /><rect x="19" y="19" width="38" height="20" rx="2" fill={COBRE} /></>
          : <><rect x="12" y="10" width="52" height="38" rx="6" fill={TIZA} />{lamparas4()}</>}
      </g>
      <circle cx="78" cy="70" r="21" fill={TIZA} />
    </g>
  );
}

// El escudo entero; t = ancho en px.
export function Escudo({ t = 48, className = "", titulo = "La Liguilla" }) {
  const clip = useId().replace(/:/g, "");
  return (
    <svg className={`escudo ${className}`} width={t} height={Math.round(t * 1.1)} viewBox="0 0 120 132" role={titulo ? "img" : undefined} aria-label={titulo || undefined} aria-hidden={titulo ? undefined : "true"}>
      <defs><clipPath id={clip}><path d={SILUETA} /></clipPath></defs>
      <g clipPath={`url(#${clip})`}>
        <rect width="120" height="132" fill={VERDE} />
        {t >= DESDE_COMPLETO ? <Completo /> : <Pequeno minimo={t < DESDE_REDUCIDO} />}
      </g>
      <path d={SILUETA} fill="none" stroke={TIZA} strokeWidth="5" />
    </svg>
  );
}
