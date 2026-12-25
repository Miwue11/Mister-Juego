// Pantalla completa de un jugador (como la de Mister), que se desliza en vertical: cabecera con foto, cifras,
// avisos, próximo partido (y si sale de titular), puntos por jornada, evolución del valor, detalles y últimos
// movimientos. Abajo, fija, la barra con lo que puedes hacer: pujar, clausular/ofertar o gestionarlo si es tuyo.
import { useEffect, useState } from "react";
import { doc, setDoc } from "firebase/firestore";
import { db } from "../../config/firebase.js";
import { watchDoc } from "../../services/store.js";
import { bloquearFondo, soltarFondo } from "../../components/hoja.jsx";
import { PuntosJornadas } from "../../components/PuntosJornadas.jsx";
import { ValorGrafica } from "../../components/ValorGrafica.jsx";
import { PuntosDeJornada } from "../../components/partido/PuntosDeJornada.jsx";
import { BotonFavorito } from "./BotonFavorito.jsx";
import { HojaPuja } from "../../components/hojas/HojaPuja.jsx";
import { HojaClausula } from "../../components/hojas/HojaClausula.jsx";
import { HojaJugador } from "../../components/hojas/HojaJugador.jsx";
import { Avisos } from "./Avisos.jsx";
import { BarraAcciones } from "./BarraAcciones.jsx";
import { Cabecera } from "./Cabecera.jsx";
import { Cifras } from "./Cifras.jsx";
import { Movimientos } from "./Movimientos.jsx";
import { ProximoPartido } from "./ProximoPartido.jsx";
import { jugadorCompleto, modoDe } from "./datos.js";
import { SobreFichaCtx } from "../../state/pantallaJugador.js";
import { useHistorialJugador } from "./useHistorialJugador.js";

// Historial del jugador (fichas/m{id}); si aún no existe, se pide a la app de cláusulas.
function useFicha(id) {
  const [ficha, setFicha] = useState(undefined);
  useEffect(() => {
    if (!id) return;
    return watchDoc("fichas/m" + id, d => {
      setFicha(d || null);
      if (!d) setDoc(doc(db, "fichasPedidas", String(id)), { ts: Date.now() }).catch(() => {});
    }, () => setFicha(null));
  }, [id]);
  return ficha;
}

// Pantalla a pantalla completa: bloquea el fondo y, con Escape, vuelve (salvo que `puedeCerrar` sea false por tener una hoja abierta).
function useComoPantalla(puedeCerrar, onClose) {
  useEffect(() => { bloquearFondo(); return soltarFondo; }, []);
  useEffect(() => {
    const k = e => e.key === "Escape" && puedeCerrar && onClose();
    window.addEventListener("keydown", k);
    return () => window.removeEventListener("keydown", k);
  }, [puedeCerrar, onClose]);
}

// La pantalla; `onClose` vuelve a donde estabas.
export function PantallaJugador({ j, id, accion = null, onClose, goTo }) {
  const ficha = useFicha(id);
  const { jornadas, ciclo, conLiga } = useHistorialJugador(j, id, ficha);
  const [hoja, setHoja] = useState(accion);     // acción abierta: pujar, clausular, gestionar o clausula
  const [verJ, setVerJ] = useState(null);       // jornada abierta desde la gráfica de puntos
  useComoPantalla(!hoja, onClose);
  const p = jugadorCompleto(j, id);
  const modo = modoDe(j, p);
  const cerrarHoja = () => setHoja(null);
  return (
    <SobreFichaCtx.Provider value={true}>
    <div className="pj" role="dialog" aria-modal="true" aria-label={p.n}>
      <div className="pj-top">
        <button className="pj-volver" onClick={onClose} aria-label="Volver">
          <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M19 12H5M11 6l-6 6 6 6" /></svg>
        </button>
        <BotonFavorito id={p.id} />
      </div>
      <div className="pj-cuerpo">
        <Cabecera p={p} />
        <Cifras p={p} ficha={ficha} jornadas={conLiga ? jornadas : null} />
        <Avisos j={j} p={p} ficha={ficha} ciclo={ciclo} />
        <ProximoPartido j={j} p={p} ficha={ficha} onPartido={() => goTo?.("jornada", { n: j.actual?.numero })} />
        {jornadas.length > 0 && <section className="pj-sec"><h3>Puntos</h3><PuntosJornadas jornadas={jornadas} onJornada={setVerJ} /></section>}
        {ficha?.valores?.length > 1 && <section className="pj-sec"><h3>Valor</h3><ValorGrafica valores={ficha.valores} /></section>}
        {(ficha?.edad || ficha?.altura) && (
          <section className="pj-sec"><h3>Detalles</h3>
            <div className="pj-detalles">
              {ficha.edad && <div><b>{ficha.edad}</b><small>Edad</small></div>}
              {ficha.altura && <div><b>{(ficha.altura / 100).toFixed(2).replace(".", ",")} m</b><small>Altura</small></div>}
            </div>
          </section>
        )}
        <Movimientos j={j} p={p} />
        {ficha === null && <p className="note">Cargando historial…</p>}
      </div>
      <BarraAcciones j={j} p={p} modo={modo} abrir={setHoja} />
      {verJ && <PuntosDeJornada n={verJ} id={p.id} onClose={() => setVerJ(null)} />}
      {hoja === "pujar" && <HojaPuja j={j} p={{ ...p, ...p.item, valor: p.valor }} puja={j.misPujas.find(x => String(x.playerId) === String(p.id))} onClose={cerrarHoja} sinFicha />}
      {hoja === "clausular" && <HojaClausula j={j} p={p} onClose={cerrarHoja} sinFicha />}
      {(hoja === "gestionar" || hoja === "clausula") && <HojaJugador j={j} p={p} pestana={hoja === "clausula" ? "clausula" : "vender"} enVenta={!!p.item} onClose={cerrarHoja} />}
    </div>
    </SobreFichaCtx.Provider>
  );
}
