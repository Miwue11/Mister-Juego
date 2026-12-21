// Estado de la alineación que estás editando: parte de la guardada y lleva la cuenta de titulares,
// banquillo, capitán y formación, con las acciones para mover jugadores. No guarda nada por sí solo.
import { useEffect, useMemo, useState } from "react";
import { MAX_BANQUILLO, parseFormacion, sinJugador } from "../../../shared/reglas.js";
import { intercambiar, recortarOnce } from "../../lib/alinear.js";

const VACIA = { formacion: "4-4-2", titulares: [], banquillo: [], capitan: null };

// Devuelve la alineación en edición y sus acciones.
export function useAlineacion(j) {
  // Tu plantilla, ordenada por puesto y, dentro de cada puesto, de más a menos valor.
  const plantilla = useMemo(() => j.plantillaDe(j.me).sort((a, b) => a.pos - b.pos || b.valor - a.valor), [j]);
  const guardada = j.miEquipo.alineacion || VACIA;
  const [al, setAl] = useState(guardada);
  // Si cambia la guardada (desde otro móvil o tras guardar), se vuelve a ella.
  useEffect(() => setAl(guardada), [JSON.stringify(guardada)]);

  const porId = Object.fromEntries(plantilla.map(p => [p.id, p]));
  // Solo cuentan los jugadores que siguen siendo tuyos.
  const titulares = (al.titulares || []).filter(id => porId[id]);
  const banquillo = (al.banquillo || []).filter(id => porId[id]);
  const need = parseFormacion(al.formacion);
  const sucio = JSON.stringify(al) !== JSON.stringify(guardada);
  const set = cambios => setAl(a => ({ ...a, ...cambios }));

  const acciones = {
    // Al once, si queda hueco en su línea.
    titular: id => {
      const p = porId[id];
      const enLinea = titulares.filter(x => porId[x]?.pos === p.pos).length;
      if (enLinea >= need[p.pos]) return;
      set({ titulares: [...titulares, id], banquillo: banquillo.filter(x => x !== id) });
    },
    // Al banquillo (deja de ser capitán si lo era).
    suplente: id => banquillo.length < MAX_BANQUILLO && set({ banquillo: [...banquillo.filter(x => x !== id), id], titulares: titulares.filter(x => x !== id), capitan: al.capitan === id ? null : al.capitan }),
    // Fuera de la convocatoria.
    fuera: id => set(sinJugador({ ...al, titulares, banquillo }, id)),
    capitan: id => set({ capitan: id }),
    intercambiar: (a, b) => set(intercambiar({ titulares, banquillo, capitan: al.capitan }, a, b)),
    // Cambiar de formación: se quedan los titulares que caben en la nueva.
    formacion: f => {
      const quedan = recortarOnce(titulares, f, id => porId[id]?.pos);
      set({ formacion: f, titulares: quedan, capitan: quedan.includes(al.capitan) ? al.capitan : null });
    },
    deshacer: () => setAl(guardada)
  };

  // Papel de un jugador en la alineación en edición.
  const rol = id => (titulares.includes(id) ? "titular" : banquillo.includes(id) ? "banquillo" : "fuera");

  return { rol, plantilla, porId, guardada, al: { ...al, titulares, banquillo }, need, sucio, acciones };
}
