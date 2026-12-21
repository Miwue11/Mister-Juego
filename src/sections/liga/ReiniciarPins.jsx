// Admin: reiniciar a quien haya olvidado su PIN (se cierra su sesión y entra con su nombre y un PIN provisional que le das tú).
import { useState } from "react";
import { Card } from "../../components/Card.jsx";
import { useAccion } from "../../hooks/useAccion.js";
import { displayName } from "../../lib/format.js";
import { reiniciarJugador } from "../../services/ligas.js";

export function ReiniciarPins({ j }) {
  const run = useAccion();
  const [reiniciar, setReiniciar] = useState(null);
  const [dado, setDado] = useState(null);   // { m, pin }: el PIN provisional recién creado, para decírselo
  const otros = j.miembros.filter(m => m !== j.me);
  if (!otros.length) return null;
  return (
    <Card title="PIN olvidado">
      <p className="note">Se cierra su sesión. Te damos un PIN provisional para que se lo digas: entra con su nombre y ese PIN.</p>
      {dado && <p className="note">PIN provisional de {displayName(dado.m)}: <b>{dado.pin}</b>. No se vuelve a mostrar.</p>}
      <div className="btns">
        {otros.map(m => reiniciar === m
          ? <button key={m} className="btn bad" onClick={() => run(() => reiniciarJugador(j.codigo, j.me, m, j.liga.miembros[m]?.uids), `${displayName(m)} reiniciado`, pin => { setReiniciar(null); setDado({ m, pin }); })}>¿Reiniciar a {displayName(m)}? Sí</button>
          : <button key={m} className="btn ghost sm" onClick={() => setReiniciar(m)}>Reiniciar a {displayName(m)}</button>)}
      </div>
    </Card>
  );
}
