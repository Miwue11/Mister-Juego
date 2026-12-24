// Vistas de los jugadores de un partido y cuál se abre en cada uno.

export const VISTAS = [{ value: "liga", label: "Mi liga" }, { value: "once", label: "Alineaciones" }, { value: "todos", label: "Todos" }];

// La elegida o, si aún no se ha elegido, la de entrada: Alineaciones si el partido no ha empezado y ya hay
// alineación probable o confirmada; si no, `inicial`.
export function vistaPartido(m, elegida, inicial = "liga") {
  return elegida ?? (m.estado === "fixture" && m.once ? "once" : inicial);
}
