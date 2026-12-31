// Consumo de consultas por temporada y por mes de cada proveedor (VALOR-004). Estimación, no medición.
// Ejecutar: node docs/fuentes-datos/consumo.mjs
const PARTIDOS = 380, DIAS = 310, MES_FUERTE = 60, DIA_FUERTE = 10; // 60 = seis jornadas en un mes, con entre semana
const APLAZADOS = 10;                                             // partidos que se vuelven a leer enteros
const CORREGIDOS = Math.round(PARTIDOS * 0.05);                    // con una pasada extra por rectificación

// porPasada = consultas de cada lectura completa; pasadas = lecturas por partido; previas = antes de empezar; diarias = calendario
const planes = {
  "ESPN hoy (cada 20 min hasta 36 h desde el inicio)": { porPasada: 1, pasadas: 108, previas: 0, diarias: 72 },
  "ESPN propuesto (6 en juego + 4 después)": { porPasada: 1, pasadas: 10, previas: 1, diarias: 4 },
  "PitchAPI gratis (+1 h, +3 h, +24 h, +72 h)": { porPasada: 6, pasadas: 4, previas: 2, diarias: 2, cupoDia: 15000 },
  "Statpad gratis solo tras el partido (3 lecturas)": { porPasada: 4, pasadas: 3, previas: 0, diarias: 2, cupoMes: 2500 },
  "Statpad gratis como principal (VALOR-003)": { porPasada: 1, pasadas: 32, previas: 0, diarias: 6.2, cupoMes: 2500 }
};
const pct = (n, cupo) => cupo ? ` (${(100 * n / cupo).toFixed(1)} % del cupo)` : "";

for (const [nombre, p] of Object.entries(planes)) {
  const partido = p.porPasada * p.pasadas + p.previas;
  const temporada = PARTIDOS * partido + APLAZADOS * partido + CORREGIDOS * p.porPasada + DIAS * p.diarias;
  const mes = MES_FUERTE * partido + 31 * p.diarias, dia = DIA_FUERTE * partido + p.diarias;
  console.log(`${nombre}\n  partido ${partido} · temporada ${Math.round(temporada)} · mes fuerte ${Math.round(mes)}${pct(mes, p.cupoMes)} · día fuerte ${Math.round(dia)}${pct(dia, p.cupoDia)}`);
}
console.log(`PitchAPI, cargar de una vez las 17 jornadas jugadas: ${170 * 6} consultas; y la 25/26 entera: ${PARTIDOS * 6}`);
