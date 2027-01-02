# Reloj externo del árbitro (plan B)

Apagado por defecto. Encenderlo solo si GitHub vuelve a no lanzar los flujos a su hora.

Qué hace: un script en tu cuenta de Google (`reloj/reloj-arbitro.gs`) mira cada 5 minutos el
árbitro, la jornada en directo y la sincronización con Mister, y lanza el que lleve retraso
(15, 4 y 200 minutos). Gratis y sin tarjeta.

## Actualizar el reloj que ya está encendido

1. En <https://github.com/settings/personal-access-tokens> abre `reloj-arbitro` → *Edit* →
   *Repository access*: añade `Mister` junto a `Mister-Juego` → *Update*. El token no cambia.
2. En <https://script.google.com> abre el script, sustituye todo el código por el nuevo y guarda.
3. Elige la función `encender` y pulsa *Ejecutar*.

## Encender (unos 10 minutos, desde el ordenador)

1. **Token de GitHub**: abre <https://github.com/settings/personal-access-tokens/new>.
   - Nombre: `reloj-arbitro`. Caducidad: la más larga que te ofrezca.
   - Repository access: *Only select repositories* → `Mister-Juego` y `Mister`.
   - Permissions → Repository → **Actions: Read and write**. Nada más.
   - *Generate token* y cópialo.
2. **Script**: abre <https://script.new>, borra lo que haya y pega `reloj/reloj-arbitro.gs`. Guarda.
3. **Guardar el token**: engranaje *Configuración del proyecto* → *Propiedades del script* →
   añadir `GITHUB_TOKEN` con el token copiado. No lo pegues en el código ni en ningún chat.
4. **Arrancar**: en el editor elige la función `encender`, pulsa *Ejecutar* y acepta los permisos
   (Google avisa de que la app no está verificada: es tu propio script).

Comprobar: en *Ejecuciones* sale `tic` cada 5 minutos sin errores.

## Apagar

Ejecuta `apagar`. Para quitarlo del todo, borra además el token en GitHub.

## A tener en cuenta

- El token permite manejar los workflows de los dos repos (lanzarlos, cancelarlos, desactivarlos),
  no cambiar el código. Si se filtra, bórralo en GitHub.
- Si el token caduca o GitHub rechaza la llamada, Google te manda un correo.
- Si GitHub cae entero (no solo los horarios), este reloj tampoco puede lanzar nada.
