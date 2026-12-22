// Resumen de las reglas de la liga tal y como están configuradas.
import { Card } from "../../components/Card.jsx";
import { formatMillions } from "../../lib/format.js";
import { pesosDe, textoPuntuacion } from "../../../shared/reglas.js";
import { M } from "../../components/liga/Opciones.jsx";

// Tabla con las reglas actuales de la liga.
export function Reglas({ j }) {
  const c = j.config;
  const items = [
    ["Saldo inicial", formatMillions(c.saldoInicial)],
    ["Mercado", `${c.tamMercado} jugadores, 48 h, cierra a las ${c.cierreHora}:00`],
    ["Puja máxima", `saldo + ${c.pujaExtraPct} % de tu plantilla`],
    ["Cláusula", `${(c.clausulaPct / 100).toLocaleString("es-ES")} × su valor. Cada salto suma un tercio de la original y cuesta el 40 % de lo que sube`],
    ["Blindaje", `${c.blindajeHoras} h tras fichar`],
    ["Puntuación", textoPuntuacion(pesosDe(c))],
    ["Capitán", c.capitan ? "Sí (×2)" : "No"],
    ["Huecos del once", c.onceAuto ? "se rellenan solos al empezar la jornada" : "cuentan −4"],
    ["Capitán automático", c.capitan && c.capitanAuto ? "si no eliges, el de mejor media" : "No"],
    ["Banquillo", c.suplentes ? "entra si un titular no juega (misma posición)" : "no puntúa; solo el comodín cambia el once"],
    ["Salarios", c.salarios ? `${c.salarioPct} % por jornada` : "No"],
    ["Venta inmediata", c.ventaInmediata ? `${c.ventaPct} % del valor` : "No"],
    ["Oferta al vender", `a las 5:00 y 17:00, ${c.ofertaMaquina === "valor" ? "su valor" : "±5 % de su valor"}`],
    ["Plantilla", `máx. ${c.maxPlantilla}`],
    ["Premios", `${Array.from({ length: 5 }, (_, i) => M(Math.max(c.premioMin, c.premio1 - i * c.premioPaso))).join(", ")} M${c.premioIdeal ? ` + ${M(c.premioIdeal)} M por once ideal` : ""}`],
    ["Saldo", c.negativoCero ? "en positivo 1 h antes del primer partido o 0 puntos y 0 de premio" : "puedes jugar en negativo"],
    ["Alineación", "bloqueada con la jornada en juego"],
    ["Comodín", c.comodines ? `${c.comodines} cambio${c.comodines === 1 ? "" : "s"} por temporada en juego, solo en positivo` : "No"],
    ["Clausulazos", c.clausulasEnJornada ? "abiertos siempre" : "cerrados las 24 h antes de que empiece cada jornada (también las adelantadas); con los partidos en juego, abiertos"],
    ["Ofertas", `entre vosotros; al aceptarla se le retira el dinero al que ofrece y el traspaso se hace en el cierre del mercado (ya no se puede retirar; si el dueño se echa atrás o falla, el dinero vuelve); sin respuesta caducan a las ${c.ofertaHoras} h`]
  ];
  return (
    <Card title="Reglas">
      {items.map(([k, v]) => <div key={k} className="row pl"><span className="sub">{k}</span><b style={{ textAlign: "right" }}>{v}</b></div>)}
    </Card>
  );
}
