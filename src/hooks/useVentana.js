// Teclado de las ventanas (hojas, ficha del jugador y tutorial): al abrirse, el foco entra; Tab da la vuelta dentro;
// Escape cierra solo la de arriba; y al cerrarse, el foco vuelve a donde estaba.
import { useEffect, useRef } from "react";

const SE_ENFOCAN = 'a[href],button:not([disabled]),input:not([disabled]),select:not([disabled]),textarea:not([disabled]),[tabindex="0"]';

// Ventanas abiertas: { el, nivel, antes, cerrar }. Manda la de nivel más alto y, entre iguales, la última.
const abiertas = [];
const deArriba = () => abiertas.reduce((a, v) => (!a || v.nivel >= a.nivel ? v : a), null);

// Tab en el último control vuelve al primero (y al revés); con el foco fuera, entra.
function darLaVuelta(e, el) {
  const lista = [...el.querySelectorAll(SE_ENFOCAN)].filter(x => x.getClientRects().length);
  if (!lista.length) { e.preventDefault(); return; }
  const primero = lista[0], ultimo = lista[lista.length - 1], ahora = document.activeElement;
  const fuera = !el.contains(ahora);
  if (e.shiftKey ? fuera || ahora === primero || ahora === el : fuera || ahora === ultimo) {
    e.preventDefault();
    (e.shiftKey ? ultimo : primero).focus();
  }
}

function alPulsar(e) {
  const v = deArriba();
  if (!v) return;
  if (e.key === "Tab") darLaVuelta(e, v.el);
  else if (e.key === "Escape") v.cerrar.current?.();
}

// Con el dedo no se vuelve a un campo de texto: abriría el teclado del móvil.
const abreTeclado = el => el.matches("input,textarea") && window.matchMedia("(pointer:coarse)").matches;

function enfocar(el) {
  if (el?.isConnected && !abreTeclado(el)) el.focus({ preventScroll: true });
}

// Dónde estaba el foco; si ya se abrió una ventana encima (la ficha que nace con su hoja), lo que apuntó ella.
function focoDeAntes() {
  const ahora = document.activeElement;
  const encima = abiertas.find(v => v.nivel > 0 && v.el.contains(ahora));
  return encima ? encima.antes : ahora;
}

function cerrarVentana(v) {
  abiertas.splice(abiertas.indexOf(v), 1);
  if (!abiertas.length) window.removeEventListener("keydown", alPulsar);
  const queda = deArriba();
  enfocar(queda && !queda.el.contains(v.antes) ? queda.el : v.antes);
}

// `ref`: la ventana (con tabIndex -1); `onCerrar`: qué hace Escape (nada si falta); `nivel`: 1 para las que van sobre otra.
export function useVentana(ref, onCerrar, nivel = 0) {
  const cerrar = useRef(onCerrar);
  cerrar.current = onCerrar;
  useEffect(() => {
    const v = { el: ref.current, nivel, antes: focoDeAntes(), cerrar };
    if (!abiertas.length) window.addEventListener("keydown", alPulsar);
    abiertas.push(v);
    if (deArriba() === v && !v.el.contains(document.activeElement)) enfocar(v.el);
    return () => cerrarVentana(v);
  }, []);
}
