# VALOR-002 · Arranque 2027/28 sin Mister

Estudio del 30/12/2026 sobre [v3 del PR #93](https://github.com/Miwue11/Mister-Juego/tree/31c57f149cc10a96fbe5332696b8511369287879/docs/valor-propio). Sin integración ni despliegue. Parámetros de ensayo, pendientes de validación.

## 1. Precio de salida común

**Antes** El precio heredado condicionaba la primera valoración. **Propuesta** Todos los mánagers parten de la misma referencia MPR aunque sus ligas puntúen distinto.

Reconstruir 2026/27 con datos autorizados, incluidos goles y tarjetas. Fijar versión del MPR, puesto y fecha de corte. Por puesto calcular la presencia media A sobre partidos elegibles y la calidad media Q por aparición. Excluir bajas confirmadas, aplazados aún sin jugar y datos incompletos. Un suplente sin minutos cuenta para presencia, un cero jugando cuenta para calidad.

| Grupo | Antes | Propuesta para estimar puntos por partido |
|---|---|---|
| Continúan, incluso si cambian de club en Primera | La mezcla al 50 % trata igual dos partidos y treinta. | Con n partidos elegibles, j apariciones y S puntos MPR, usar a=(j+4A)/(n+4), q=(S+10Q)/(j+10) y E=a·q. |
| Ascendidos | Trasladar la nota de Segunda tal cual supone que ambas competiciones son iguales. | Usar a=(j+8A)/(n+8) con su historial de Segunda. Para calidad, comparar con otros ascendidos del mismo puesto. |
| Fichajes de otras ligas | Sin referencia propia, un titular y un reserva pueden salir al mismo precio. | Usar a=(j+12A)/(n+12) con su historial de origen y calibrar calidad por liga de origen y puesto. |

Para ambos grupos nuevos, con métricas equivalentes, ajustar q como Q más la diferencia entre su media y la de origen multiplicada por j/(j+10) y por un factor entre 0 y 1. Estimar ese factor por mínimos cuadrados sin intercepto sobre las desviaciones de jugadores trasladados en temporadas anteriores, usando sus primeras diez apariciones en Primera como destino. Exigir 30 casos comparables y mejora frente a Q en otra temporada. Si faltan casos, variación o equivalencia, usar Q. Sin apariciones, usar Q. Sin datos fiables de minutos, usar A. Sin histórico por puesto, usar medias globales propias. Sin muestra global, aplazar la apertura competitiva.

**Ejemplo inventado.** A=0,6, Q=4, n=16, j=14 y S=120 dan a=0,82, q=6,67 y E≈5,47. Con escala ilustrativa 4,14 sale un objetivo de unos 15,39 M. Recalcular la escala sobre todo el catálogo antes de asignar precios.

Fijar un presupuesto propio de ensayo de 3,5 M por jugador activo. Aplicar la curva v3 con exceso positivo sobre 1,56 y comprobar que la suma sea alcanzable antes de resolverla. Empezar sin demanda ni inercia de verano. Abrir entre 0,16 y 26 M. El límite diario rige desde el segundo precio. Validar por puesto, especialmente porteros, y por origen con cuatro partidos futuros y fechas sin usar en el ajuste.

## 2. Datos, permisos y continuidad

**Antes** El cálculo de goles y tarjetas todavía pasaba por Mister. **Propuesta** Obtener cada partido completo de una fuente autorizada para que sus puntos y su precio se puedan reconstruir sin Mister.

| Dato | Fuente propuesta y alternativa |
|---|---|
| Calendario, aplazamientos, equipos, plantillas, dorsales y traspasos | [Sportmonks](https://www.sportmonks.com/football-api/enterprise-plan/). Mantener la última plantilla verificada si falla. Fijar el puesto fantasy por regla propia al inscribir al jugador. |
| Onces, minutos, goles, asistencias, penaltis, tarjetas y estadísticas individuales | [Sportmonks v3](https://docs.sportmonks.com/v3/tutorials-and-guides/tutorials/lineups-and-formations). Contrastar por partido duelos, recuperaciones, pérdidas y paradas con lo que exige MPR. [API-Football](https://www.api-football.com/news/post/how-to-save-calls-to-the-api) como reserva solo tras comprobar permisos y equivalencia. |
| Lesiones y sanciones | Usar las bajas de Sportmonks por encuentro. Si falta fecha de inicio o alta, dejarla desconocida. No inferir sanciones por contar tarjetas. |
| Notas AS, Marca, MD y Sofascore | Mantener solo con licencia de cada titular o distribuidor autorizado. Sin ella, ofrecer MPR desde el inicio de temporada y explicar qué modos quedan fuera. |
| Fotos y escudos | Usar material con derechos acreditados o camisetas e iniciales propias. |

**Condiciones consultadas.** La página comercial de Sportmonks contempla juegos y almacenamiento, pero su [artículo 6](https://www.sportmonks.com/terms-of-service/) exige consentimiento escrito y separa los derechos de imagen. Exigir cobertura contractual de fantasy, histórico, conservación tras la baja, derivados MPR y visualización. [API-Football](https://www.api-football.com/terms) advierte que no concede por sí sola derechos de publicación y que fantasy puede exigir otras licencias. No hay permiso confirmado para ninguno.

Descartar como fuentes automáticas sin autorización [ESPN](https://support.espn.com/hc/en-us/articles/360035445091-Terms-of-Use) por las [restricciones de extracción de Disney](https://disneytermsofuse.com/spanish/), [FútbolFantasy, §4](https://www.futbolfantasy.com/aviso-legal) por la ausencia de cesión para explotación y [Sofascore](https://www.sofascore.com/terms-and-conditions) por sus límites a la agregación. No se ha certificado cobertura de 2027/28 ni se han contratado servicios.

**Antes** Un cambio de proveedor podía romper el historial. **Propuesta** Conservar una ficha por jugador, club y partido con identificador propio inmutable. Relacionar proveedor, tipo e identificador externo con el interno y fechas de validez. Confirmar coincidencias de jugador por nombre normalizado, nacimiento y club en esa fecha. Revisar ambigüedades sin unir por nombre solo. Conservar el partido al aplazarlo y la persona al cambiar de club.

**Antes** Un dato ausente podía parecer una mala actuación. **Propuesta** Mostrar «pendiente» y conservar el último precio afectado. Cambiar de fuente por partido completo, evitar duplicados y recalcular una sola vez cuando llegue la corrección. Antes del corte, resolver los 20 casos sin pareja citados en §2, comprobar todos los jugadores activos, reconstruir tres jornadas completas sin llamadas ni claves de Mister y comparar eventos, puntos y saldos. Si falla la prueba, mantener el ensayo fuera de competición.
