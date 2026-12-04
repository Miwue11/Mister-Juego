// Todos los jugadores de LaLiga, con buscador y filtros (como la pestaña Jugadores de Mister).
import { useFavoritos } from "../../hooks/useFavoritos.js";
import { FilaBuscador } from "./FilaBuscador.jsx";
import { useMemo, useState } from "react";
import { Card, Empty } from "../../components/Card.jsx";
import { useAbrirJugador } from "../../state/pantallaJugador.js";
import { clausulaDe } from "../../../shared/reglas.js";
import { useJuego } from "../../state/JuegoProvider.jsx";

const ORDEN = { valor: ["Valor", p => p.valor], pts: ["Puntos", p => p.pts || 0], avg: ["Media", p => p.avg || 0], racha: ["Racha", p => (p.r || []).reduce((a, x) => a + (+x || 0), 0)], sube: ["Sube hoy", p => (p.v || 0) - (p.vp || 0)], clausula: ["Cláusula", p => p.clausula || 0] };
const sinTilde = s => String(s || "").normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();

// Sección «Jugadores»: todos los de LaLiga con filtros (puesto, libres, en el mercado, de rivales, míos, favoritos)
// y orden (también por cláusula).
export function Jugadores() {
  const j = useJuego();
  const [q, setQ] = useState("");
  const [pos, setPos] = useState(0);
  const [filtro, setFiltro] = useState("todos");
  const [orden, setOrden] = useState("valor");
  const [favs, alternarFav] = useFavoritos();
  const enMercado = useMemo(() => new Map((j.mercado?.items || []).map(i => [i.id, i])), [j.mercado]);
  const lista = useMemo(() => {
    const t = sinTilde(q.trim());
    return j.pool
      .map(p => {
        const f = j.fichajes[p.id];
        const valor = j.valorDe(p.id);
        return { ...p, valor, dueno: f?.dueno || null, f, clausula: f ? clausulaDe(f, valor, j.config) : null, item: enMercado.get(p.id) };
      })
      .filter(p => (!pos || p.pos === pos) && (!t || sinTilde(p.n).includes(t)))
      .filter(p => filtro === "todos" || (filtro === "libres" && !p.dueno) || (filtro === "mercado" && p.item) || (filtro === "rivales" && !!p.dueno && p.dueno !== j.me) || (filtro === "mios" && !!j.me && p.dueno === j.me) || (filtro === "favoritos" && favs.has(String(p.id))))
      .sort((a, b) => ORDEN[orden][1](b) - ORDEN[orden][1](a))
      .slice(0, 80);
  }, [j.pool, j.fichajes, j.valorDe, j.me, enMercado, q, pos, filtro, orden, favs]);

  const abrirJ = useAbrirJugador();
  const abrir = p => abrirJ(p.id);
  return (
    <>
      <div className="filtros">
        <input type="search" placeholder="Buscar jugador" value={q} onChange={e => setQ(e.target.value)} aria-label="Buscar jugador" />
        <div className="chips">
          {[[0, "Todos"], [1, "PT"], [2, "DF"], [3, "MC"], [4, "DL"]].map(([v, l]) => <button key={v} type="button" className={`chip-f ${pos === v ? "on" : ""}`} onClick={() => setPos(v)}>{l}</button>)}
        </div>
        <div className="grid2">
          <select value={filtro} onChange={e => setFiltro(e.target.value)} aria-label="Filtro">
            <option value="todos">Todos</option><option value="libres">Libres</option><option value="mercado">En el mercado</option><option value="rivales">De rivales</option><option value="mios">Míos</option><option value="favoritos">Favoritos</option>
          </select>
          <select value={orden} onChange={e => setOrden(e.target.value)} aria-label="Ordenar por">
            {Object.entries(ORDEN).map(([k, [l]]) => <option key={k} value={k}>{l}</option>)}
          </select>
        </div>
      </div>
      {lista.length ? (
        <Card>
          {lista.map(p => <FilaBuscador key={p.id} j={j} p={p} fav={favs.has(String(p.id))} onFav={() => alternarFav(p.id)} onAbrir={() => abrir(p)} />)}
        </Card>
      ) : <Empty>Ningún jugador con esos filtros.</Empty>}
    </>
  );
}
