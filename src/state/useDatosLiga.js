// Suscripciones en tiempo real a todo lo que el juego lee de Firestore (liga, mercado, equipos, jornada…).
import { usaNotas, pesosDe } from "../../shared/reglas.js";
import { useWatchCol, useWatchDoc } from "./useWatch.js";

export function useDatosLiga(uid, codigo, liga) {
  const usuario = useWatchDoc(uid ? `usuarios/${uid}` : null);
  const L = p => (uid && codigo ? `ligas/${codigo}/${p}` : null);
  const config = useWatchDoc(L("juego/config"));
  const mercado = useWatchDoc(L("juego/mercado"));
  const valores = useWatchDoc(L("juego/valores"));
  const pool = useWatchDoc(uid ? "pool/actual" : null);
  const estadoMister = useWatchDoc(uid ? "mister/estado" : null);   // sesión de Mister: ok, caducidad
  const fotos = useWatchDoc(uid ? "fotos/actual" : null);
  const actual = useWatchDoc(uid ? "jornada/actual" : null);
  const laliga = useWatchDoc(uid ? "jornada/laliga" : null);
  // Calendario de todas las jornadas (lo guarda la app de cláusulas leyendo Mister), con adelantados y aplazados.
  const calendario = useWatchDoc(uid ? "jornada/calendario" : null);
  const arbitro = useWatchDoc(L("juego/arbitro"));
  // Resumen de la temporada y crónica de la última jornada (lo escribe el árbitro al cerrar cada jornada).
  const temporada = useWatchDoc(L("juego/temporada"));

  const equiposRows = useWatchCol(L("juegoEquipos"));
  const fichajesRows = useWatchCol(L("juegoFichajes"));
  // Quién soy en esta liga (para leer solo mi saldo y mis pujas, que nadie más puede ver).
  const yo = Object.entries(liga?.miembros || {}).find(([, m]) => (m.uids || []).includes(uid))?.[0] || null;
  const miSaldo = useWatchDoc(yo ? L("juegoSaldos/" + yo) : null);
  const miBaja = useWatchDoc(yo ? L("juegoBajas/" + yo) : null);   // has pedido abandonar y el árbitro aún no ha pasado
  const misFavoritos = useWatchDoc(yo ? L("juegoFavoritos/" + yo) : null);
  const miBorrador = useWatchDoc(yo ? L("juegoBorradores/" + yo) : null);
  const pujasRows = useWatchCol(yo ? L("juegoPujas") : null, yo ? ["member", yo] : null);
  // Solo las pendientes: las aceptadas, rechazadas y caducadas no se enseñan en ningún sitio y, si se
  // leyeran todas, cada vez que alguien abre la app se pagaría una lectura por cada una del historial.
  const ofertasRows = useWatchCol(L("juegoOfertas"), ["estado", ["pendiente", "acordada"]]);
  const cesionesRows = useWatchCol(L("juegoCesiones"), ["estado", "pendiente"]);
  const ventasRows = useWatchCol(L("juegoVentas"));
  const perfilesRows = useWatchCol(L("juegoPerfiles"));
  const n = actual?.numero;
  const jornadaJuego = useWatchDoc(n ? L("juegoJornadas/" + n) : null);
  // Jornadas sin cerrar: la anterior sigue contando en la general aunque Mister ya haya pasado a la siguiente.
  const abiertasRows = useWatchCol(L("juegoJornadas"), ["cerrada", false]);
  const notas = useWatchDoc(uid && n && usaNotas(pesosDe(config)) ? "notas/j" + n : null);
  return { usuario, config, mercado, valores, pool, estadoMister, fotos, actual, laliga, calendario, arbitro, temporada, equiposRows, fichajesRows,
    miSaldo, miBaja, misFavoritos, miBorrador, pujasRows, ofertasRows, cesionesRows, ventasRows, perfilesRows, jornadaJuego, abiertasRows, notas };
}
