# App Check (preparado, apagado)

App Check hace que solo La Liguilla (la web y el APK de Android, que abre la web) pueda leer y escribir
en Firebase. Un programa de fuera que copie la configuración pública de la web no podría hacer
peticiones, así que no podría gastar lecturas ni dinero a tu costa con el plan Blaze.

El código ya está en la app (`src/config/appCheck.js`) pero **no hace nada hasta que pongas la clave**.

## Cuándo activarlo

Antes de pasar el proyecto al plan Blaze (o justo después, antes de mover nada a Cloud Functions).

## Pasos

1. **Crear la clave de reCAPTCHA Enterprise** (gratis hasta 10.000 comprobaciones al mes)
   - Google Cloud → proyecto `clausulas-mister` → «reCAPTCHA» → «Crear clave».
   - Tipo: **Sitio web**. Dominios: `miwue11.github.io`.
   - Desmarca «Usar desafío de casilla» (App Check la usa en segundo plano, sin que el usuario vea nada).
   - Copia el **ID de la clave** (es pública, no es un secreto).

2. **Registrar la app en App Check**
   - Firebase → proyecto → «App Check» → «Apps» → la app web → proveedor **reCAPTCHA Enterprise**
     → pega el ID de la clave → Guardar.

3. **Poner la clave en GitHub**
   - Repositorio `Mister-Juego` → Settings → Secrets and variables → Actions → pestaña **Variables**
     → «New repository variable» → nombre `APPCHECK_KEY`, valor: el ID de la clave.
   - Es una *variable*, no un secreto: la clave es pública y va dentro de la web.
   - Publica de nuevo (cualquier cambio en `main` o «Publicar el juego» a mano).

4. **Mirar unos días sin exigirlo**
   - Firebase → App Check → «APIs» → Cloud Firestore: verás el % de peticiones «verificadas».
   - Cuando casi todas lo sean (la gente tiene que abrir la versión nueva), pulsa **«Aplicar» (Enforce)**
     en Cloud Firestore. Desde ese momento, lo que no venga de la app se rechaza.

5. **El árbitro y los scripts de GitHub no se ven afectados**: usan la cuenta de servicio (Admin SDK),
   que App Check no bloquea.

## Si algo va mal

- Si tras «Aplicar» alguien no puede entrar: en App Check, «Desaplicar» en Cloud Firestore (inmediato)
  y revisa que la clave y el dominio sean correctos.
- Las capturas automáticas usan el emulador, donde App Check está apagado.
