// Sesión y liga abierta: quién eres (uid anónimo), qué liga tienes abierta y su documento.
import { useCallback, useEffect, useMemo, useState } from "react";
import { watchSession } from "../services/session.js";
import { getLiga, setLiga } from "../lib/liga.js";
import { codigoTrasladado } from "../services/ligas.js";
import { accionesDe } from "../services/acciones/index.js";
import { useWatchDocInfo } from "./useWatch.js";

export function useSesionLiga() {
  const [uid, setUid] = useState(null);
  const [authError, setAuthError] = useState(null);
  useEffect(() => watchSession(setUid, e => setAuthError(e.message)), []);

  const [codigo, setCodigoState] = useState(getLiga());
  const [portada, setPortada] = useState(null); // al salir a la portada, ¿abrir «Crear» o «Unirse»?
  // Acciones atadas a la liga abierta: si cambias de liga, las nuevas van a la nueva y las que estaban
  // en marcha terminan en la suya.
  const acc = useMemo(() => (codigo ? accionesDe(codigo) : null), [codigo]);
  const cambiarLiga = useCallback(c => { setLiga(c); setCodigoState(c || null); }, []);
  const irAPortada = useCallback(modo => { setPortada(modo || null); cambiarLiga(null); }, [cambiarLiga]);
  const ligaInfo = useWatchDocInfo(uid && codigo ? `ligas/${codigo}` : null);
  // La liga ya no existe: si le han cambiado el código se sigue en el nuevo; si la han borrado, de vuelta a «Mis ligas». Solo si Firestore ha
  // confirmado que no existe, nunca por un error de lectura (sin red, cuota…).
  useEffect(() => {
    if (ligaInfo.existe !== false || ligaInfo.error) return;
    let vivo = true;
    codigoTrasladado(uid, codigo).catch(() => null).then(c => vivo && cambiarLiga(c));
    return () => { vivo = false; };
  }, [ligaInfo.existe, ligaInfo.error, uid, codigo, cambiarLiga]);
  return { uid, authError, codigo, portada, acc, cambiarLiga, irAPortada, liga: ligaInfo.v };
}
