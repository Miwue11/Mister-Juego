# VALOR-003 · Datos de LaLiga para La Liguilla en 2027/28

**Estudio preparado el 30/12/2026.** Todas las consultas enlazadas son de esa fecha. Sin altas, pagos, pruebas con claves, cambios en la app ni despliegue. Ningún proveedor garantiza hoy la cobertura de 2027/28.

**Empezaría por Statpad Free.** Es el único de esta selección con una muestra española pública que permite seguir un remate desde el jugador hasta las coordenadas sin pagar. Reservaría unos 12 € para Live Football API si demuestra que resuelve las expulsiones y las bajas. No daría por cubierto el MPR completo en directo con ninguno de los tres presupuestos.

**Antes** el plan dependía de una fuente principal cuyas condiciones, según el encargo, impiden automatizar la recogida. **Propuesta** probar una fuente gratuita que permite guardar los datos y dejar pendientes las jugadas dudosas para evitar puntos injustos.

## 1. Qué compra cada presupuesto

Una descarga compartida para 3–5 ligas privadas, 380 partidos, 38 jornadas, 20 equipos y hasta 550 jugadores. Los importes son de datos, sin coste de Actions, Firebase ni trabajo. Cada fila de la matriz pesa igual. La cobertura estricta cuenta solo «Sí» de al menos una fuente. La columna siguiente añade los parciales como techo de investigación, no como datos resueltos. No son porcentajes de partidos completos ni una medición de disponibilidad.

|Tope y fuentes|Gasto estimado en 10 meses|Cobertura estricta|Incluyendo parciales|Imprescindibles completos|Qué queda abierto|
|---|---:|---:|---:|---:|---|
|0 € · S + C|0 €|12/35 = 34,3 %|19/35 = 54,3 %|8/11|Cambios de hora, minutos y clase de expulsión requieren validación. Faltan bajas, xG nativo y acciones individuales avanzadas.|
|50 € · S + L|11,34 € una vez|13/35 = 37,1 %|22/35 = 62,9 %|8/11|Añade sanciones y una segunda lectura de tarjetas. No acredita todas las fechas de regreso ni las siete estadísticas individuales.|
|150 € · S + L + B GOAT dos meses|102,10 €|21/35 = 60,0 % al reconstruir|29/35 = 82,9 %|9/11 al reconstruir|Intercepciones sin confirmar y xG agregado. Fuera de esos meses, la cobertura ordinaria sigue en 13/35.|
 
La tercera opción presupone que GOAT deja recuperar todo el tramo anterior. Un mes tras la primera vuelta y otro tras la última jornada sirven para auditar el modelo. Si basta un único cierre, serían **56,72 €** con L. Si no se puede recuperar el histórico, descartar esta opción. Ninguna acredita las cuatro notas solicitadas, derechos sobre fotos ni Segunda en el paquete considerado.

### Evidencia por dato

**S** Statpad Free · **L** Live Football API Starter · **C** SportScore gratuito · **B** BALLDONTLIE La Liga GOAT. **Sí** significa documentado específicamente para Primera, aunque un campo pueda faltar. **Parcial** significa incompleto, derivado o condicionado. **No** indica exclusión o ausencia en el conjunto documentado para ese uso. **?** significa sin verificar. No se trasladan muestras inglesas a España. openplay se trata aparte porque es un archivo histórico.

|Dato|S|L|C|B|Detalle|
|---|---|---|---|---|---|
|1. Calendario y reprogramación|Parcial|Parcial|Parcial|Parcial|Comparar horas y estados. Sin garantía de aviso.|
|2. Resultado|Sí|Sí|Sí|Sí|Marcador final|
|3. Once inicial|Sí|Sí|Parcial|Sí|Confirmado, separado del probable|
|4. Sustituciones|Sí|Sí|Parcial|Sí|Entra y sale|
|5. Minutos jugados|Parcial|?|?|Sí|Reconstruibles con descuento|
|6. Goles|Sí|Sí|Parcial|Sí|Autor|
|7. Penaltis|Sí|Parcial|?|Parcial|Comprobar también fallados y parados|
|8. Autogoles|Sí|Sí|?|Sí|Distinguir autor y equipo beneficiado|
|9. Asistencias|Sí|Sí|?|Sí|Cuando se registra asistente|
|10. Doble amarilla frente a roja directa|Parcial|Parcial|Parcial|Parcial|L prevé indicador opcional, falta caso español|
|11. Paradas|Sí|?|?|Sí|Por portero, validar nulos|
|12. Remate con jugador, minuto, tipo y posición|Sí|Parcial|?|Parcial|B solo total y a puerta|
|13. xG por jugador|No|Parcial|?|Sí|B suma por partido, L sin enlace inequívoco|
|14. Encajados mientras juega|Parcial|Parcial|Parcial|Parcial|Derivar con orden de eventos|
|15. Faltas|Sí|?|?|Sí|Cometidas y recibidas|
|16. Entradas|No|?|?|Sí|Por jugador y partido|
|17. Intercepciones|No|?|?|Parcial|B muestra el campo nulo|
|18. Despejes|No|?|?|Sí|Por jugador y partido|
|19. Duelos|No|?|?|Sí|Ganados y perdidos|
|20. Pases|No|?|?|Sí|Totales y acertados|
|21. Pases clave|No|?|?|Sí|Sin sustituirlos por asistencias|
|22. Regates|No|?|?|Sí|Intentados y completados|
|23. Altas y bajas|Parcial|Parcial|No|Parcial|Diferencias de plantilla, sin prueba de traspaso|
|24. Puesto|Sí|Sí|?|Sí|Posición de plantilla|
|25. Dorsal|Sí|Sí|?|Sí|Puede cambiar|
|26. Lesión con regreso previsto|No|Parcial|No|Parcial|B admite fecha nula|
|27. Sanciones|?|Sí|?|?|Baja confirmada para un partido|
|28. Once probable|Parcial|?|?|?|S estima por repetición|
|29. Nota SofaScore|?|?|No|?|Nota propia de B no equivale|
|30. Nota AS|?|?|No|?|Sin atribución comprobada|
|31. Nota Marca|?|?|No|?|Sin atribución comprobada|
|32. Nota MD|?|?|No|?|Sin atribución comprobada|
|33. Fotos con licencia|?|?|?|?|Una URL no da permiso|
|34. Segunda española|No|?|?|?|Sin cobertura demostrada en estos planes|
|35. Otras ligas|Parcial|Parcial|Parcial|No|B contratado solo para Primera|

**Comprobado** aquí significa leído en documentación oficial o visto en una respuesta pública, sin comprobar el servicio autenticado. **Según terceros** no se ha usado ninguna afirmación externa al proveedor para puntuar cobertura. **No verificado** incluye la ejecución desde GitHub Actions en los cuatro servicios, la factura final, la independencia de sus proveedores originales y cualquier garantía de continuidad. No se han repetido los servicios ya descartados. No encontré una tarifa de estudiante verificable que mejorase estas opciones.

## 2. Coste y capacidad

Los precios oficiales son en USD. Para poder comparar usé el [BCE del 29/12/2026](https://www.ecb.europa.eu/stats/policy_and_exchange_rates/euro_reference_exchange_rates/html/eurofxref-graph-usd.en.html), último cambio visible, 1 € = 1,0662 USD, y el [tipo general español del 21 %](https://sede.agenciatributaria.gob.es/Sede/iva/calculo-iva-repercutido-clientes/tipos-impositivos-iva.html) como escenario si se añade al precio. Estimación = USD × 1,21 / 1,0662. Si ya incluye impuestos, dividir solo por 1,0662. No consta el impuesto efectivo del cobro en España ni la comisión de cambio. Recalcular antes de contratar.

|Plan y tarifa oficial|Mes o compra|Diez meses con IVA estimado|Condiciones de gasto|
|---|---:|---:|---|
|[S Free](https://statpad.dev/pricing/)|0|0 €|2.500 lecturas por periodo mensual, 1/s, ráfaga 10. Sin transmisión continua.|
|[C comunitario](https://sportscore.com/developers/terms/)|0|0 €|Unas 10.000 peticiones por IP y 24 h. Exige atribución.|
|[L Starter](https://www.live-football-api.com/pricing)|9,99 USD por 50.000 créditos|11,34 € todo el curso|Sin caducidad del saldo ni mensualidad. 2/s, ráfaga 5. Estadística avanzada a 5 créditos.|
|[B Free / ALL-STAR](https://laliga.balldontlie.io/)|0 / 9,99 USD al mes|0 / 113,37 €|5 / 60 por minuto. Gratis solo equipos, jugadores, plantillas y clasificación. ALL-STAR añade encuentros, eventos y onces, sin estadísticas individuales de partido.|
|[B GOAT](https://laliga.balldontlie.io/)|39,99 USD ≈ 45,38 € al mes|453,84 €|600/min. Una competición. Se puede cancelar por meses. Anuales de ALL-STAR y GOAT a 95,90 y 383,90 USD por adelantado.|
|[openplay](https://github.com/lmmaster/openplay)|0|0 €|Descarga puntual, sin servicio en directo.|

**S.** Dos lecturas del once + 24 del diario de cambios cada cinco minutos durante 120 minutos + jugadas y estadísticas al final, a las 2 h y a las 24 h = 32 por encuentro. Mes exigente de 60 partidos × 32 + 62 consultas de calendario cercano + 20 equipos × 5 revisiones de plantilla + 31 consultas de movimientos = **2.113/2.500**. Quedan 387 para paginación, calendario lejano en bloques de 31 días, repeticiones y probables. Temporada base 380 × 32 + 10 × 193 = **14.090**. El límite se aplica cada mes. Una página adicional por lectura de cambios podría agotarlo. Reducir frecuencia si sube el consumo. Las respuestas 304 no cuentan.

**L.** Según la [tabla de créditos](https://www.live-football-api.com/docs), 60 consultas de detalle cada dos minutos + 3 repasos + 2 onces + 2 bajas + 2 avanzadas × 5 = 77 créditos por partido. Con dos calendarios diarios durante 310 días y 45 repasos semanales de 20 plantillas, **380 × 77 + 620 + 900 = 30.780/50.000**. Margen de 19.220 para otras páginas y revisiones. Una consulta por minuto elevaría el total a 53.580 y exigiría otra compra. Son escenarios de consumo, no una promesa de frecuencia desde Actions.

**C.** Incluso diez partidos el mismo día con 120 consultas por encuentro y tres repasos, más 24 listados, suman 1.254/24 h. La IP de salida puede compartirse. Respetar cualquier límite efectivo inferior.

**B.** Presupuestar dos páginas de estadísticas por partido, cuatro páginas de calendario y 20 plantillas por corte con hasta 100 filas por página. Para 380 partidos son 784 peticiones, unas 2.352 si se repite el conjunto tres veces. A 60/min bastarían unos 40 minutos con GOAT. La prueba a 5/min necesitaría unos 157 minutos para una pasada. Verificar los cursores y el histórico antes de contar con ello.

## 3. Qué respalda cada proveedor

Las estimaciones de mantenimiento son horas mensuales propias tras la integración, no compromisos del proveedor. Suponen una tabla de equivalencias persistente y una revisión semanal de excepciones. En todos los casos, «en directo» no fija un plazo de cierre. No encontré garantías de corrección final a una hora concreta.

### S · Statpad

- **Evidencia.** [Cobertura española y muestra](https://statpad.dev/laliga-api/), [jugadas del Atlético–Barcelona](https://statpad.dev/samples/laliga-atletico-barcelona/plays.json) y [diccionario](https://statpad.dev/docs/soccer). La muestra tiene 90 eventos. El gol de Fermín en el 66 incluye asistente, parte del cuerpo y posición. El resumen por jugador incluye paradas, faltas y autogoles. Las entradas, pases, intercepciones y despejes del equipo no permiten repartir méritos individuales. El once orientativo procede de los cinco últimos partidos. La lista española de lesiones está vacía.
- **Uso.** [Condiciones §14–15](https://statpad.dev/terms/) permiten acceder a la API y «use, store and display Statpad Data inside Your Products» con plan activo. Encaja con consulta automática y almacenamiento interno para el fantasy privado. No entregar el flujo bruto. Al terminar el plan pueden mantenerse resultados ya mostrados en la app, sin ofrecer el archivo como servicio.
- **Operación.** Datos españoles desde noviembre de 2026. Riesgo alto por poco historial. Sin registro de cortes verificado. Corrige durante y poco después del partido, con versiones por identificador y diario de al menos siete días. Conservar la versión mayor y reconciliar la ficha final. Sin plazo exacto.
- **Prueba.** Free con clave sin tarjeta, suficiente para medir páginas, cambios, expulsiones y retraso del once. Evitar la prueba Pro con renovación automática. Cruce medio, 2–4 h/mes por nombres deportivos, cambios de club y falta de fecha de nacimiento fiable.

### L · Live Football API

- **Evidencia.** [LaLiga](https://www.live-football-api.com/la-liga-api?lang=en) confirma eventos, onces, bajas y plantillas. En la [documentación](https://www.live-football-api.com/docs), `is_second_yellow` e `is_penalty` son opcionales. Ausencia del primero no prueba roja directa. El ejemplo avanzado es inglés. Si `has_advanced_data` es falso faltan los datos y no se cobran esos cinco créditos. El mapa usa dorsal, minuto, desenlace y coordenadas de 0 a 100. El xG por minuto y equipo no identifica siempre al tirador.
- **Uso.** [Condiciones §5–6.1](https://www.live-football-api.com/terms) conceden «the rights to use, store, commercially exploit, resell, and redistribute API data». Permiten la API para la app privada y guardado interno. Tras 12 meses seguidos sin suscripción, pago ni consulta correcta termina la licencia y hay que borrar o anonimizar irreversiblemente los datos en 30 días salvo obligación legal. El saldo sin caducidad no cambia esa regla. No incluye una licencia general sobre imágenes.
- **Operación.** Eventos en directo. Demora final y rectificaciones sin verificar. [Estado oficial](https://status.live-football-api.com/) del 30/12, 99,98 % global en 90 días, con cortes el 29/12 de 16 min 11 s en calendario y 16 min 1 s en partidos de jugador. Antigüedad no verificada, riesgo medio por interrupciones y cobertura variable.
- **Prueba.** Clave y 500 créditos iniciales sin tarjeta. Cinco partidos a 77 consumen 385. Probar histórico con dos amarillas, penalti fallado, bajas y tiros simultáneos. Comprobar si los créditos de bienvenida habilitan el extra avanzado. Para pagar admite tarjeta y otros medios. Cruce medio-alto, 3–5 h/mes, sobre todo por dorsales repetidos entre equipos y cambios de número.

### C · SportScore

- **Evidencia.** [API de fútbol](https://sportscore.com/developers/football-api/) lista Primera española, pero la muestra no demuestra cada evento en España. Lista en vivo cada 60 s y ficha cada 30 s. No incluye lesiones, fichajes ni notas. Sin plazo de corrección, antigüedad ni cortes verificados. Riesgo alto como base por cuota compartida y falta de permiso inequívoco para archivo.
- **Uso.** [Condiciones](https://sportscore.com/developers/terms/) admiten «Non-commercial community tools, fan sites, Discord/Telegram bots» y «Cache API responses in your own infrastructure». API automática y caché temporal para uso no comercial, con enlace visible «Powered by SportScore» en cada pantalla que muestre sus datos. Sin autorización comprobada para histórico permanente en Firebase. Si no se admite la atribución, excluir C.
- **Prueba.** Gratuito sin clave, registro ni tarjeta. Verificar en Primera eventos, identificadores y disponibilidad desde la IP de salida. Cruce medio, 1–3 h/mes usándolo solo para contrastar, sin copiar al histórico.

### B · BALLDONTLIE

- **Evidencia.** [Documentación exclusiva de La Liga](https://laliga.balldontlie.io/), apartado Player Match Stats. En el ejemplo de partido 2569, jugador 1714, figuran 102 minutos, 1,34 xG, 25 pases, dos pases clave, cuatro duelos ganados, tres perdidos, una entrada y tres despejes. Intercepciones es nulo. No demuestra ceros ni disponibilidad universal. Historial anunciado desde 2010, sin garantía de igual profundidad por año. Actualiza partidos en curso, sin demora final ni política de correcciones verificadas. Edad del servicio y cortes sin verificar. Riesgo medio por coste y campos nulos.
- **Uso.** [Condiciones §6](https://www.balldontlie.io/terms) permiten «copy, cache, store, archive, modify, combine, analyze» y uso personal mediante la API. Se conservan datos lícitamente adquiridos y derivados después de cancelar, respetando las condiciones y derechos ajenos. Cancelación al final del periodo, sin contar con devolución parcial.
- **Prueba.** Clave y siete días de GOAT con medio de pago y cobro posterior si no se cancela. Probar partidos anteriores al alta, porteros, nulos, fechas de regreso y diferencias con S. No se inició. Cruce medio, 2–4 h por mes activo con identificadores de equipo, jugador y partido.

### Archivo auxiliar gratuito · openplay

[Datos y licencia](https://github.com/lmmaster/openplay) de 2014/15 a 2025/26, 4.559 de 4.560 encuentros españoles. Incluye remates con xG, eventos con coordenadas, onces y estadísticas por partido. No aporta directos, lesiones ni correcciones de 2027/28. No se suma como proveedor operativo. Para entrenar bastaría una descarga de la tabla de tiros y otra de partidos, sin consulta por encuentro. Sin tarifa, tarjeta o clave indicada para la descarga pública. Límites de alojamiento, funcionamiento en Actions y calendario de nuevas versiones no verificados.

El autor declara «The data is licensed under Creative Commons Attribution 4.0 (CC-BY 4.0)». Permite conservar y transformar con crédito a openplay (Noah Bair), enlace a [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) e indicación de cambios. Verificar procedencia y derechos de terceros antes de incorporarlo. Riesgo alto de que la instantánea no se actualice, sin cortes ni antigüedad del proyecto comprobados. Prueba gratuita de una temporada para validar orientación, ausencias y definiciones. Cruce bajo si se entrena sin nombres, 2–4 h iniciales de preparación y menos de 1 h/mes de mantenimiento del archivo.

## 4. Orden de consulta por dato

Cada celda indica **principal → plan B → último recurso**. Los números corresponden a la matriz. D es cálculo propio solo con entradas válidas, V es contraste manual puntual con información de uso permitido, P es dejar pendiente o sin mostrar. C solo contrasta en caché con atribución. B solo interviene en los cortes pagados. Si falla la condición indicada se salta esa alternativa. No hay tres proveedores acreditados para cada campo.

|Dato|0 €|Hasta 50 €|Hasta 150 €|
|---|---|---|---|
|1–2. Horario y resultado|S → C → V|S → L → V|S → L → B|
|3–4 y 6. Once, cambios y goles|S → C → V|S → L → V|S → L → B|
|5. Minutos|D sobre S → V → P|D sobre S → D sobre L → P|D sobre S → B → V|
|7–9. Penaltis, autogoles y asistencias|S → V → P|S → L → V|S → L → B|
|10. Motivo de expulsión|S con secuencia explícita → V → P|L con marca → S → V|L con marca → S → V|
|11 y 15. Paradas y faltas|S → V → P|S → V → P|S → B → V|
|12. Tiros completos|S → V → P|S → L si identifica → P|S → L si identifica → P|
|13. xG|D validado → V → P|D → L si unívoco → P|D → B agregado → L si unívoco|
|14. Encajados en campo|D sobre S → V → P|D sobre S → D sobre L → P|D sobre S → D sobre L → V|
|16–22. Acciones por jugador|Sin fuente → V → P|Sin fuente → V → P|B si hay dato → V → P|
|23–25. Movimientos, puesto y dorsal|S → V → P|S → L → V|S → L → B|
|26. Lesión y vuelta|Sin fuente → V → P|L para baja → V → P|L → B si hay fecha → V|
|27. Sanciones|Sin fuente → V → P|L → V → P|L → V → P|
|28. Probables|S → D → P|S → D con bajas L → P|S → D con bajas L → P|
|29–32. Notas externas|Sin fuente → V → P|Sin fuente → V → P|Sin fuente → V → P|
|33. Fotos|Sin licencia → imagen propia autorizada → P|Igual|Igual|
|34. Segunda|Sin fuente → V → P|Sin fuente → V → P|Sin fuente → V → P|
|35. Otras ligas|S si existe → C → P|S → L → P|S → L → P|

### Cálculos que sí merecen una prueba

- **Minutos y goles en campo.** Abrir intervalos con los titulares y cerrarlos al cambio, expulsión o final. Ordenar por periodo, minuto, añadido y secuencia. Si coinciden gol y sustitución sin orden fiable, dejar pendiente. Revertir anulaciones y asignar autogoles al marcador correcto. Conservar separados tiempo con descuento y minuto reglamentario.
- **xG propio.** Orientar todos los tiros hacia la misma portería y convertir la escala al campo de referencia. Estimar probabilidad de gol con distancia, ángulo, parte del cuerpo y situación si existe en ambos conjuntos. Separar penaltis y excluir autogoles. Entrenar con gol real, sin desenlace del tiro ni posición final como predictores. Reservar 2025/26 para comparar calibración por tramos y error de Brier contra una tasa fija. Volver a medir en partidos de S antes de usarlo. No asignar xG por coincidencia de minuto.
- **Plantillas.** Identificador propio permanente, equivalencias por fuente y club con fechas de vigencia. Cruzar nombre normalizado y alias, equipo, puesto y dorsal en esa fecha. Resolver a mano homónimos y cesiones. No inferir lesión por ausencia ni sanción firme por acumulación sin confirmación.
- **MPR.** Nunca repartir totales del equipo ni convertir campos ausentes en cero. Comparar una variante reducida por puesto con los partidos completos de B. No cambiar puntuaciones ya cerradas por contratar datos más tarde.

## 5. Decisión y cinco comprobaciones para Claude

**Recomendación.** Probar S gratis y usar C únicamente si encaja la atribución. Pasar a L como complemento si demuestra casos que S no resuelve. Reservar B para una auditoría si sus datos históricos mejoran la valoración por puesto. Si las siete acciones son imprescindibles cada jornada, ninguna combinación queda validada dentro del presupuesto.

**Los dos riesgos mayores** son la corta trayectoria de S en España y que los huecos individuales penalicen especialmente a defensas y porteros. Cambiaría de fuente principal si S falla desde Actions, supera su cuota real o pierde eventos decisivos y L supera la misma prueba. Descartaría el gasto en B si no recupera lo anterior al alta o sus nulos impiden distinguir ausencia de actividad.

Pruebas propuestas, no ejecutadas. Requieren autorización aparte cuando impliquen cuentas, pagos o infraestructura.

1. **Acceso y coste.** Verificar condiciones vigentes para 2027/28, almacenamiento y baja, atribución, precio final español y una consulta legítima desde Actions por proveedor. Ante bloqueo, descartar esa vía.
2. **Carga y tiempos.** Reproducir tres jornadas, una con partidos simultáneos. Medir paginación, créditos, hora del once, retraso del directo y diferencias al final, +2 h y +24 h. Exigir margen mensual de al menos 10 %.
3. **Jugadas decisivas.** Incluir doble amarilla, roja directa, penalti fallado, autogol, parada, VAR y cambio en el minuto de un gol. Exigir que ningún caso ambiguo se puntúe automáticamente.
4. **Identidad y plantillas.** Cruzar los 20 clubes y hasta 550 jugadores. Revisar cualquier duplicado, cesión, cambio de dorsal, regreso sin fecha y aplazamiento. Medir cuántos requieren intervención.
5. **MPR e histórico.** Probar en B partidos anteriores al alta, medir nulos por puesto y comparar tiros, xG y paradas con S y L. Comprobar si la variante reducida altera sistemáticamente la clasificación por posición antes de elegir.
