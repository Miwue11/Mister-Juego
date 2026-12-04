// Calendario de una jornada por días, con la hora o el resultado de cada partido.
import { useState } from "react";
import { Card, Empty } from "../../components/Card.jsx";
import { bloqueJornada } from "../../../shared/reglas.js";
import { diaDe, fecha } from "../../lib/partidos/partidos.js";
import { HojaPartido } from "../../components/partido/HojaPartido.jsx";
import { FilaPartido } from "./FilaPartido.jsx";

// Calendario de una jornada: partidos por día, con los adelantados y aplazados señalados.
export function Calendario({ j, n, partidos, cargado }) {
  const [abierto, setAbierto] = useState(null);
  if (!cargado) return <Empty>El calendario se está cargando de Mister; aparece en unos minutos.</Empty>;
  if (!partidos.length) return <Empty>Sin partidos para esta jornada.</Empty>;
  const b = bloqueJornada(partidos);
  const dias = [];
  for (const m of partidos) {
    const d = m.ts ? diaDe(m.ts) : "Sin fecha";
    if (!dias.length || dias[dias.length - 1].d !== d) dias.push({ d, ms: [] });
    dias[dias.length - 1].ms.push(m);
  }
  return (
    <Card>
      {dias.map(({ d, ms }) => (
        <div key={d} className="cal-dia">
          <span className="quien">{d}</span>
          {ms.map(m => <FilaPartido key={m.id} j={j} m={m} onAbrir={() => setAbierto(m)} etiqueta={b.adelantados.includes(m) ? "adelantado" : b.aplazados.includes(m) ? "aplazado" : null} />)}
        </div>
      ))}
      {abierto && <HojaPartido n={n} partido={abierto} onClose={() => setAbierto(null)} />}
    </Card>
  );
}
