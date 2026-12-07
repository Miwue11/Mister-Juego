// Ficha completa de un jugador: cifras, gráficas de puntos y valor, y sus próximos partidos.
import { Icono } from "./Iconos.jsx";
import { useEffect, useState } from "react";
import { formatMillions } from "../lib/format.js";
import { useJuego } from "../state/JuegoProvider.jsx";
import { doc, setDoc } from "firebase/firestore";
import { db } from "../config/firebase.js";
import { watchDoc } from "../services/store.js";
import { PuntosJornadas } from "./PuntosJornadas.jsx";
import { ValorGrafica } from "./ValorGrafica.jsx";
import { HojaPartido } from "./partido/HojaPartido.jsx";
import { Foto, Escudo, PosTag, Miembro, Racha, Delta } from "./jugador/index.js";

// Ficha completa del jugador (como la de Mister): cabecera tipo marcador, cifras, próximo partido,
// puntos de todas las jornadas y evolución del valor. El historial sale de fichas/m{id}; si aún no
// existe, se pide a la app de cláusulas (fichasPedidas) y aparece en su siguiente lectura.
export function Ficha({ p, valor }) {
  const j = useJuego();
  const [verJ, setVerJ] = useState(null);
  const [ficha, setFicha] = useState(undefined);
  useEffect(() => {
    if (!p?.id) return;
    return watchDoc("fichas/m" + p.id, d => {
      setFicha(d || null);
      if (!d) setDoc(doc(db, "fichasPedidas", String(p.id)), { ts: Date.now() }).catch(() => {});
    }, () => setFicha(null));
  }, [p?.id]);
  const prox = ficha?.proximo?.ts > Date.now() ? ficha.proximo : null;
  const r0 = j?.rivales?.[p.eq];
  const r = r0 && r0.estado !== "played" ? r0 : null;
  const partido = prox ? { local: prox.local, visitante: prox.visitante, ts: prox.ts } : r ? { local: r.casa ? p.eq : r.rival, visitante: r.casa ? r.rival : p.eq, ts: r.ts } : null;
  const dueno = j?.fichajes?.[p.id]?.dueno;
  return (
    <div className="ficha">
      <div className="ficha-band">
        <span className="jfoto big"><Foto p={p} grande /><PosTag pos={p.pos} /></span>
        <div className="ficha-id">
          <b className="ficha-nom">{p.n}</b>
          <span className="sub"><Escudo eq={p.eq} esc={p.esc} size={16} />{ficha?.edad ? <span>{ficha.edad} años</span> : null}{ficha?.altura ? <span>{ficha.altura} cm</span> : null}{dueno && <Miembro m={dueno} />}</span>
          {(p.les || ficha?.lesion) && <span className="les-t"><Icono n="lesion" /> {ficha?.lesion || p.les}</span>}
        </div>
      </div>
      <div className="cifras">
        <div><span className="k">Valor</span><b>{formatMillions(valor ?? p.v)}</b><Delta v={p.v} vp={p.vp} /></div>
        <div><span className="k">Puntos</span><b>{p.pts ?? "–"}</b><small>{ficha?.partidos != null ? `${ficha.partidos} partidos` : ""}</small></div>
        <div><span className="k">Media</span><b>{p.avg != null ? String(p.avg).replace(".", ",") : "–"}</b><small>{ficha?.goles != null ? `${ficha.goles} goles` : ""}</small></div>
      </div>
      {partido && (
        <div className="partido">
          <Escudo eq={partido.local} size={22} /><span className="vs">vs</span><Escudo eq={partido.visitante} size={22} />
          <span className="sub">{new Date(partido.ts).toLocaleString("es-ES", { weekday: "short", day: "numeric", month: "short", hour: "2-digit", minute: "2-digit", timeZone: "Europe/Madrid" })}</span>
        </div>
      )}
      {verJ && <HojaPartido n={verJ} jugador={p.id} eq={p.eq} onClose={() => setVerJ(null)} />}
      {ficha?.jornadas?.length ? <PuntosJornadas jornadas={ficha.jornadas} onJornada={setVerJ} /> : p.r?.length > 0 && <div className="ficha-racha"><span className="k">Últimas jornadas</span><Racha r={p.r} numeros /></div>}
      {ficha?.valores?.length > 1 && <ValorGrafica valores={ficha.valores} />}
      {ficha === null && <p className="note">Cargando historial…</p>}
    </div>
  );
}

let hojasAbiertas = 0, scrollGuardado = 0;
