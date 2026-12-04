// Archivo de calendario (.ics) para añadir el inicio de una jornada al calendario del móvil.


// Evento de calendario con la hora de cierre del once y avisos 1 día y 2 h antes.
export function icsJornada(n, inicio, liga = "La Liguilla") {
  const f = t => new Date(t).toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "");
  const txt = [
    "BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//La Liguilla//ES", "BEGIN:VEVENT",
    `UID:cantal-${n}-${inicio}@cantal`, `DTSTAMP:${f(Date.now())}`, `DTSTART:${f(inicio)}`, `DTEND:${f(inicio + 36e5)}`,
    `SUMMARY:${liga}: empieza la jornada ${n}`, "DESCRIPTION:Revisa tu once antes del primer partido.",
    "BEGIN:VALARM", "TRIGGER:-P1D", "ACTION:DISPLAY", "DESCRIPTION:Mañana empieza la jornada", "END:VALARM",
    "BEGIN:VALARM", "TRIGGER:-PT2H", "ACTION:DISPLAY", "DESCRIPTION:En 2 h se cierra tu once", "END:VALARM",
    "END:VEVENT", "END:VCALENDAR"
  ].join("\r\n");
  return "data:text/calendar;charset=utf-8," + encodeURIComponent(txt);
}
