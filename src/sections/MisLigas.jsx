// Mis ligas: todas las ligas en las que juegas desde este móvil, para ir cambiando entre ellas.
import { useEffect, useState } from "react";
import { arrayRemove, collection, doc, getDoc, getDocs, setDoc } from "firebase/firestore";
import { db } from "../config/firebase.js";
import { Card } from "../components/Card.jsx";
import { useAccion } from "../hooks/useAccion.js";
import { displayName, formatMillions } from "../lib/format.js";
import { useJuego } from "../state/JuegoProvider.jsx";

const ESTADO = { activa: ["En juego", "v"], arrancar: ["Arrancando", "a"], espera: ["En espera", ""] };

// Lo que se enseña de cada liga: tu nombre, en qué estado está, tu saldo y tu puesto.
async function resumen(codigo, uid) {
  const l = await getDoc(doc(db, "ligas", codigo));
  if (!l.exists()) return { codigo, fuera: true };
  const liga = l.data();
  const yo = Object.entries(liga.miembros || {}).find(([, m]) => (m.uids || []).includes(uid))?.[0];
  if (!yo) return { codigo, nombre: liga.nombre, fuera: true };
  const r = { codigo, nombre: liga.nombre, yo, jugadores: Object.keys(liga.miembros || {}).length };
  try {
    const c = await getDoc(doc(db, "ligas", codigo, "juego", "config"));
    r.estado = c.data()?.estado || "espera";
    r.cerrada = !!c.data()?.cerrada && r.estado === "espera";
    if (r.estado === "activa") {
      const eq = (await getDocs(collection(db, "ligas", codigo, "juegoEquipos"))).docs.map(d => ({ n: d.id, ...d.data() }));
      const mio = eq.find(e => e.n === yo);
      if (mio) {
        r.saldo = (await getDoc(doc(db, "ligas", codigo, "juegoSaldos", yo))).data()?.saldo;
        const orden = eq.filter(e => e.inicio).sort((a, b) => (b.total || 0) - (a.total || 0));
        r.puesto = orden.findIndex(e => e.n === yo) + 1;
        r.de = orden.length;
      }
    }
  } catch { /* sin permiso o sin red: se queda con lo básico */ }
  return r;
}

// Tus ligas en este móvil, para abrir una.
export function ListaLigas({ j, alElegir }) {
  const run = useAccion();
  const [filas, setFilas] = useState(null);
  const codigos = j.misLigas || [];
  useEffect(() => {
    let vivo = true;
    Promise.all(codigos.map(c => resumen(c, j.uid).catch(() => ({ codigo: c, error: true })))).then(r => vivo && setFilas(r));
    return () => { vivo = false; };
  }, [JSON.stringify(codigos), j.uid]);
  if (!codigos.length) return <p className="note">Aún no estás en ninguna liga.</p>;
  if (!filas) return <p className="note">Cargando tus ligas…</p>;
  // La liga en la que estás primero; las que ya no son tuyas, al final.
  const orden = [...filas].sort((a, b) => (b.codigo === j.codigo) - (a.codigo === j.codigo) || (a.fuera || 0) - (b.fuera || 0));
  const quitar = c => run(() => setDoc(doc(db, "usuarios", j.uid), { ligas: arrayRemove(c) }, { merge: true }), "Quitada de tu lista");
  return orden.map(f => {
    const actual = f.codigo === j.codigo;
    if (f.fuera) return (
      <div key={f.codigo} className="liga-fila fuera">
        <span><b>{f.nombre || f.codigo}</b><small>Ya no estás en esta liga</small></span>
        <button className="btn ghost sm" onClick={() => quitar(f.codigo)}>Quitar</button>
      </div>
    );
    const [txt, cls] = f.cerrada ? ["Cerrada", "b"] : ESTADO[f.estado] || ["", ""];
    return (
      <button key={f.codigo} className={`liga-fila ${actual ? "actual" : ""}`} disabled={actual} onClick={() => alElegir(f.codigo)} aria-current={actual ? "true" : undefined}>
        <span>
          <b>{f.nombre || f.codigo}</b>
          <small>
            {f.yo ? `eres ${displayName(f.yo)}` : ""}{f.jugadores ? ` · ${f.jugadores} jugador${f.jugadores === 1 ? "" : "es"}` : ""}
            {f.saldo != null ? ` · ${formatMillions(f.saldo)}` : ""}{f.puesto ? ` · ${f.puesto}º de ${f.de}` : ""}
          </small>
        </span>
        <span className="liga-der">
          {actual ? <span className="tag own">Aquí</span> : txt && <span className={`tag ${cls}`}>{txt}</span>}
          <span className="codigo-mini">{f.codigo}</span>
        </span>
      </button>
    );
  });
}

// Sección del menú: cambiar de liga sin salir de la app, o apuntarte a otra.
export function MisLigas() {
  const j = useJuego();
  return (
    <>
      <Card title="Mis ligas">
        <p className="note" style={{ marginTop: 0 }}>Toca una liga para cambiarte a ella. Tus equipos y tu dinero de cada liga se quedan como están.</p>
        <ListaLigas j={j} alElegir={c => { window.scrollTo(0, 0); j.cambiarLiga(c); }} />
      </Card>
      <div className="entrada">
        <button className="entrada-btn crear" onClick={() => j.irAPortada("crear")}><b>Crear otra liga</b><small>Te damos un código para invitar</small></button>
        <button className="entrada-btn" onClick={() => j.irAPortada("unirse")}><b>Unirme a otra</b><small>Con el código o enlace de un amigo</small></button>
      </div>
    </>
  );
}
