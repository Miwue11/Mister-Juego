// Fondo de la portada: la tarde de lluvia en el estadio. Dos torres de focos con su luz, la lluvia y la
// grada de ladrillo al pie. Todo plano y decorativo (aria-hidden).

// Una torre de focos lejana con su haz de luz, en la posición x.
function TorreLejana({ x }) {
  return (
    <g>
      <path d={`M${x} 22 ${x - 70} 170h140z`} fill="#f2ead6" fillOpacity=".06" />
      <path d={`M${x} 34v136`} stroke="#f2ead6" strokeOpacity=".28" strokeWidth="3" />
      <rect x={x - 16} y="14" width="32" height="20" rx="2" fill="#f2ead6" fillOpacity=".5" />
    </g>
  );
}

// Rayas de lluvia en diagonal por todo el cielo.
function Lluvia() {
  const rayas = Array.from({ length: 34 }, (_, i) => `M${(i * 37) % 400} ${(i * 53) % 120}l-7 26`);
  return <path d={rayas.join("")} stroke="#f2ead6" strokeOpacity=".16" strokeWidth="1.5" strokeLinecap="round" />;
}

// La grada al pie: escalones de ladrillo y una barandilla verde.
function Grada() {
  return (
    <g>
      <path d="M0 170h400v30H0z" fill="#6a2d1d" />
      <path d="M0 178h400M0 188h400M20 170v8M60 178v10M100 170v8M140 178v10M180 170v8M220 178v10M260 170v8M300 178v10M340 170v8M380 178v10"
        stroke="#7a3725" strokeWidth="2" />
      <path d="M0 162h400" stroke="#4f6b3a" strokeWidth="3" />
      <path d="M20 162v8M60 162v8M100 162v8M140 162v8M180 162v8M220 162v8M260 162v8M300 162v8M340 162v8M380 162v8" stroke="#4f6b3a" strokeWidth="2" />
    </g>
  );
}

// El fondo completo, estirado al ancho de la portada.
export function Estadio() {
  return (
    <svg className="hero-fondo" viewBox="0 0 400 200" preserveAspectRatio="xMidYMax slice" aria-hidden="true">
      <TorreLejana x={56} />
      <TorreLejana x={344} />
      <Lluvia />
      <Grada />
    </svg>
  );
}
