// Si un jugador entró desde el banquillo o fue titular y lo cambiaron, según los eventos de su partido.
// Quien entró y luego también salió cuenta como «entra»: no fue titular.
export function cambioDe(ev) {
  if ((ev || []).some(e => e.c === "sub_in")) return "entra";
  return (ev || []).some(e => e.c === "sub_out") ? "cambiado" : null;
}
