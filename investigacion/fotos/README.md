# La Liguilla · Catálogo fotográfico del 27 de diciembre de 2026

[Catálogo de los 539 jugadores](catalogo.csv) · [143 alternativas para 108 jugadores](alternativas.csv) · [Visor local](revisar.html)

**318 jugadores con candidata (59,0 %), 315 archivos principales distintos. Ninguna autorización de publicación confirmada.** Las fotos de grupo pueden repetirse. No se incluyen imágenes en el repositorio. Los enlaces son para comprobar las fuentes. La rama no cambia la aplicación, la base de datos ni los workflows.

Descarga revisar.html y catalogo.csv de esta rama. Abre el HTML localmente y selecciona el CSV. Filtra por club, nombre o estado. Las miniaturas son opcionales y se consultan en Wikimedia. La vista circular está centrada y puede cortar al jugador. Comprueba el original antes de elegir el encuadre.

| Estado | Jugadores | Qué falta |
|---|---:|---|
| Revisar foto | 294 | Confirmar persona, encuadre, antigüedad y permisos. La ficha declara CC0, CC BY o CC BY-SA. |
| Localizar en grupo | 19 | Pistas por categoría de Commons. Confirmar al jugador y su posición en la imagen. Se excluyen del recuento individual de 294. |
| Revisar licencia | 5 | Etiquetas especiales o insuficientes para el filtro automático. |
| Sin candidata | 189 | Hay una entidad probable. Probar otras temporadas y archivos de clubes. |
| Resolver identidad | 32 | Falta una correspondencia fiable para el nombre deportivo. Obtener el nombre completo del club. |

## Cobertura por club

| Club | Plantilla | Con candidata | Pendientes |
|---|---:|---:|---:|
| Athletic Bilbao | 28 | 20 | 8 |
| Atlético Madrid | 24 | 21 | 3 |
| CA Osasuna | 25 | 15 | 10 |
| Deportivo Alavés | 25 | 12 | 13 |
| Deportivo de La Coruña | 29 | 19 | 10 |
| Elche CF | 28 | 16 | 12 |
| FC Barcelona | 26 | 24 | 2 |
| Getafe CF | 26 | 14 | 12 |
| Levante UD | 24 | 10 | 14 |
| Málaga CF | 31 | 3 | 28 |
| RC Celta de Vigo | 27 | 14 | 13 |
| RCD Espanyol | 28 | 12 | 16 |
| Racing de Santander | 28 | 10 | 18 |
| Rayo Vallecano | 28 | 19 | 9 |
| Real Betis | 26 | 21 | 5 |
| Real Madrid CF | 27 | 24 | 3 |
| Real Sociedad | 27 | 21 | 6 |
| Sevilla FC | 27 | 10 | 17 |
| Valencia CF | 30 | 16 | 14 |
| Villarreal CF | 25 | 17 | 8 |

## Cómo se obtuvo

Se leyeron los identificadores de futbolistas, nombres deportivos y códigos de club de pool/actual. Se cruzaron con las plantillas de los 20 clubes en Wikipedia en inglés, alias y la ocupación de futbolista en Wikidata. Las correspondencias son propuestas. No se dispone de una marca fiable de cantera en esta lectura. No se infiere por edad. Se descartaron coincidencias como el político Alex Padilla y la firma de Julen Agirrezabala.

Los 539 nombres se consultaron en Wikipedia en español e inglés. La columna via señala la procedencia de la selección principal, con 258 de P18, 31 de Wikipedia en inglés, 10 en español y 19 de categorías de Commons. Se consultaron otras siete ediciones para los pendientes, categorías de equipos y metadatos de Commons. La selección prioriza licencia reconocida con autor y enlace, recortes existentes, tamaño y formato vertical. No se han inspeccionado visualmente todas las imágenes. Puede haber fotos grupales también entre las de P18.

La búsqueda adicional de texto de Commons devolvió sobrecarga en 28 de 50 lotes. La cuota anónima de Openverse permitió 10 consultas, sin nuevas coincidencias fiables. No se realizó una búsqueda completa de Flickr ni se contrató ningún servicio. Las búsquedas sin resultado no prueban que no existan fotos.

Para reintentar los 221 pendientes con Python 3, ejecuta desde esta carpeta:

    python buscar.py --club "Málaga CF"
    python buscar.py

El script consulta Commons en serie y guarda pistas y caché de siete días en ~/.liguilla-fotos. No reconstruye la primera investigación ni sustituye las decisiones del catálogo. Los fallos devuelven un código distinto de cero. Las fuentes y sus respuestas pueden cambiar.

## Integración propuesta tras aprobación

1. Revisar la ficha original, identidad, edad al tomar la foto, derechos de imagen para el uso previsto y condiciones de cada archivo. Mantener bloqueadas las dudas y los menores sin autorización suficiente. Los 68 avisos de personalidad son indicativos. Un campo vacío no implica permiso. En el CSV un apóstrofo de protección precede a los autores que empiezan por un signo de fórmula.
2. Mantener un manifiesto de aprobadas por ID de jugador con evidencia privada, autor, crédito solicitado, licencia, cambios y retirada. No utilizar publicable=NO en la aplicación. Registrar rechazos para impedir reimportaciones.
3. Tras aprobación, generar WebP locales de 256 y 512 px desde los originales permitidos, con recorte manual cuando proceda. Servir desde public/jugadores, mostrar créditos y licencia desde la ficha y conservar la misma licencia en adaptaciones BY-SA. Sustituir en src/components/jugador/Foto.jsx las fuentes sin permiso por el manifiesto o la silueta. No sobrescribir fotos/actual, que actualiza sync/notas/fotos.mjs.
4. Comparar periódicamente altas y pendientes por ID y presentar las novedades para revisión. Probar fallos de carga, créditos, retirada y móvil antes de desplegar. La retirada debe eliminar el recurso y purgar cachés. Evitar versionar originales privados en Git.

Coste de consultas contratadas de esta fase: 0 €. No se han medido tamaños finales ni tráfico de producción.

Fuentes y criterios: [Wikidata](https://www.wikidata.org/wiki/Property:P18), [Commons](https://commons.wikimedia.org/wiki/Commons:Reusing_content_outside_Wikimedia), [metadatos](https://www.mediawiki.org/wiki/API:Imageinfo), [Openverse](https://api.openverse.org/). Los enlaces de cada ficha prevalecen sobre los datos resumidos. Textos y metadatos de Wikimedia sujetos a las licencias indicadas en origen.
