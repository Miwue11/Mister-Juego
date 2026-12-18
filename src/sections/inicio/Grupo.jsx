// Una tarjeta de la actividad según su grupo: lista (transacciones o cláusulas), fin de jornada o aviso suelto.
import { Icono } from "../../components/Iconos.jsx";
import { useState } from "react";
import { fecha, hace } from "./actividad.js";
import { Clausula } from "./Clausula.jsx";
import { FinJornada } from "./FinJornada.jsx";
import { Transaccion } from "./Transaccion.jsx";

const VISIBLES = 4;
// Avisos sueltos: icono, título y sección a la que lleva al tocarlo.
const AVISOS = {
  cierre: ["campana", "Mercado cerrado", "mercado"], propuesta: ["urna", "Nueva votación", "votos"], voto: ["urna", "Votación cerrada", "votos"],
  baja: ["salida", "Baja en la liga", null], inicio: ["bandera", "Arranca la liga", "mercado"]
};

// Elige la tarjeta que toca para el grupo.
export function Grupo({ gr, j, goTo }) {
  const e0 = gr.items[0];
  if (gr.g === "trans" || gr.g === "clausula") return <Lista gr={gr} j={j} />;
  if (e0.tipo === "jornada" && e0.ranking) return <FinJornada e={e0} j={j} goTo={goTo} />;
  return <Aviso e={e0} goTo={goTo} />;
}

// Título de una tarjeta de cláusulas según si todas suben, todas bajan o hay de las dos.
function tituloClausulas(items) {
  if (items.every(e => e.despues >= e.antes)) return "Nuevas subidas de cláusulas";
  if (items.every(e => e.despues < e.antes)) return "Nuevas bajadas de cláusulas";
  return "Cambios de cláusulas";
}

// Tarjeta con varias filas seguidas (transacciones o cláusulas); enseña 4 y el resto con «Ver más».
function Lista({ gr, j }) {
  const [todos, setTodos] = useState(false);
  const trans = gr.g === "trans", lista = todos ? gr.items : gr.items.slice(0, VISIBLES);
  return (
    <section className="act-card">
      <header><span>{trans ? "Nuevas transacciones en el mercado" : tituloClausulas(gr.items)}</span><time>{hace(gr.items[0].ts)}</time></header>
      {lista.map(e => (trans ? <Transaccion key={e.id} e={e} j={j} /> : <Clausula key={e.id} e={e} j={j} />))}
      {gr.items.length > VISIBLES && <button className="act-mas" onClick={() => setTodos(!todos)}>{todos ? "Ver menos" : `Ver más (${gr.items.length - VISIBLES})`}</button>}
    </section>
  );
}

// Aviso suelto (cierre, votación, baja, arranque…); si tiene sección, tocarlo lleva a ella. El cierre lleva fecha fija.
function Aviso({ e, goTo }) {
  const [icono, titulo, tab] = AVISOS[e.tipo] || ["megafono", e.titulo || "Aviso", e.tab || null];
  const Tag = tab ? "button" : "div";
  return (
    <section className="act-card">
      <header><span>{titulo}</span><time>{e.tipo === "cierre" ? fecha(e.ts) : hace(e.ts)}</time></header>
      <Tag className="act-fila act-aviso" {...(tab ? { onClick: () => goTo(tab) } : {})}>
        <span className="act-emoji"><Icono n={icono} /></span><span>{e.texto}</span>
      </Tag>
    </section>
  );
}
