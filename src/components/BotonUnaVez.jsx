// Botón que no repite su acción mientras la anterior sigue en marcha: así un doble toque no manda dos veces
// un fichaje o una venta (la segunda fallaba y salía «No se ha podido guardar» aunque la primera había ido bien).
import { useRef, useState } from "react";

// Como un <button>; `onClick` devuelve la promesa de la acción.
export function BotonUnaVez({ onClick, disabled, children, ...props }) {
  const enMarcha = useRef(false);   // corta el segundo toque aunque aún no se haya repintado
  const [ocupado, setOcupado] = useState(false);
  const pulsar = async e => {
    if (enMarcha.current) return;
    enMarcha.current = true;
    setOcupado(true);
    try { await onClick(e); }
    finally { enMarcha.current = false; setOcupado(false); }
  };
  return <button type="button" {...props} disabled={disabled || ocupado} onClick={pulsar}>{children}</button>;
}
