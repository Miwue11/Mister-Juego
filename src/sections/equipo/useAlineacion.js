// Estado de la alineación que estás editando: parte de la guardada y lleva la cuenta de titulares,
// banquillo, capitán y formación, con las acciones para mover jugadores. Cada cambio se manda a `alCambiar`.
import { useEffect, useMemo, useRef, useState } from "react";
import { MAX_BANQUILLO, parseFormacion, sinJugador } from "../../../shared/reglas.js";
import { cambiarFormacion, intercambiar, olvidarApartados, SIN_APARTADOS } from "../../lib/alinear.js";

const VACIA = { formacion: "4-4-2", titulares: [], banquillo: [], capitan: null };

// Devuelve la alineación en edición y sus acciones. `alCambiar(al, plantilla)` la guarda y devuelve si ha podido.
export function useAlineacion(j, alCambiar) {
  // Tu plantilla, ordenada por puesto y, dentro de cada puesto, de más a menos valor.
  const plantilla = useMemo(() => j.plantillaDe(j.me).sort((a, b) => a.pos - b.pos || b.valor - a.valor), [j]);
  const guardada = j.miEquipo.alineacion || VACIA;
  const [al, setAl] = useState(guardada);
  // Si cambia la guardada (desde otro móvil o tras guardar), se vuelve a ella.
  useEffect(() => setAl(guardada), [JSON.stringify(guardada)]);
  const ultimaGuardada = useRef(guardada);
  ultimaGuardada.current = guardada;
  // Titulares que no cabían en la última formación elegida: vuelven si eliges otra donde quepan.
  const apartados = useRef(SIN_APARTADOS);

  const porId = Object.fromEntries(plantilla.map(p => [p.id, p]));
  // Solo cuentan los jugadores que siguen siendo tuyos.
  const titulares = (al.titulares || []).filter(id => porId[id]);
  const banquillo = (al.banquillo || []).filter(id => porId[id]);
  const need = parseFormacion(al.formacion);
  // Aplica un cambio y lo guarda; si no se puede guardar, vuelve a lo que hay guardado.
  const set = async cambios => {
    const nueva = { ...al, titulares, banquillo, ...cambios };
    if (!nueva.titulares.includes(nueva.capitan)) nueva.capitan = null;
    setAl(nueva);
    if (!(await alCambiar(nueva, plantilla))) setAl(ultimaGuardada.current);
  };

  const movido = (...ids) => { apartados.current = olvidarApartados(apartados.current, ids); };
  const acciones = {
    // Al once, si queda hueco en su línea.
    titular: id => {
      const p = porId[id];
      const enLinea = titulares.filter(x => porId[x]?.pos === p.pos).length;
      if (enLinea >= need[p.pos]) return;
      movido(id);
      set({ titulares: [...titulares, id], banquillo: banquillo.filter(x => x !== id) });
    },
    // Al banquillo (deja de ser capitán si lo era).
    suplente: id => {
      if (banquillo.length >= MAX_BANQUILLO) return;
      movido(id);
      set({ banquillo: [...banquillo.filter(x => x !== id), id], titulares: titulares.filter(x => x !== id), capitan: al.capitan === id ? null : al.capitan });
    },
    // Fuera de la convocatoria.
    fuera: id => { movido(id); set(sinJugador({ ...al, titulares, banquillo }, id)); },
    capitan: id => set({ capitan: id }),
    intercambiar: (a, b) => { movido(a, b); set(intercambiar({ titulares, banquillo, capitan: al.capitan }, a, b)); },
    // Cambiar de formación: quien no cabe sale del once y vuelve al elegir una donde quepa.
    formacion: f => {
      const r = cambiarFormacion({ titulares, capitan: al.capitan }, apartados.current, f, id => porId[id]?.pos, id => porId[id] && !banquillo.includes(id));
      apartados.current = r.apartados;
      set({ formacion: f, titulares: r.titulares, capitan: r.capitan });
    }
  };

  // Papel de un jugador en la alineación en edición.
  const rol = id => (titulares.includes(id) ? "titular" : banquillo.includes(id) ? "banquillo" : "fuera");

  return { rol, plantilla, porId, al: { ...al, titulares, banquillo }, need, acciones };
}
