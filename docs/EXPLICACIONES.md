# Por qué son así las cosas (textos que ya no salen en la app)

Miguel prefiere una interfaz visual sin notas de ayuda. Lo que antes se explicaba en pantalla queda aquí.

## Puntos
- **MPR (hoja de partido):** ESPN no da progresión ni eficacia, así que su peso se reparte entre las demás dimensiones. Si faltan minutos o estadísticas de ESPN, la nota queda «pendiente». «Sin remates» indica que el partido no trae disparos. El MPR es experimental y solo puntúa en las ligas que lo eligen.
- **Provisional:** sin notas de los cronistas se usan los puntos de Mister hasta que lleguen.

## Mercado
- **Puja secreta:** nadie ve las pujas de los demás; cierran a la hora `cierreHora` de la liga (17:00 por defecto).
- **Ofertas de la liga:** a las 5:00 y a las 17:00; se cobran al cierre.

## Ligas
- **PIN:** el nombre es el usuario y el PIN la contraseña; se pide al entrar desde otro móvil.
- **Opciones:** con la liga en marcha, las reglas solo cambian por votación; antes de «Jugar» se aplican al pulsar el botón.
- **Premios:** por puesto de `premio1` bajando `premioPaso` hasta `premioMin`, más `premioIdeal` por titular en el once ideal. Quien empieza la jornada con el saldo negativo puntúa 0 y no cobra nada (ni el once ideal), pero conserva su puesto; los demás cobran lo suyo.
- **Votaciones:** duran `votoHoras` horas desde que se abren.

## Partidos
- **Adelantado:** la jornada empezó con él y el once queda fijo desde entonces.
- **Aplazado:** puntúa en esta jornada cuando se juegue y los premios se reparten entonces.
