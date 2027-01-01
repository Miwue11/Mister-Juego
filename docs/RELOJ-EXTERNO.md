# Reloj externo del árbitro (plan B)

Apagado por defecto. Encenderlo solo si GitHub vuelve a no lanzar el árbitro a su hora.

Qué hace: un script en tu cuenta de Google (`reloj/reloj-arbitro.gs`) mira cada 10 minutos la
última pasada y, si hace más de 15 minutos, lanza otra. Gratis y sin tarjeta.

## Encender (unos 10 minutos, desde el ordenador)

1. **Token de GitHub**: abre <https://github.com/settings/personal-access-tokens/new>.
   - Nombre: `reloj-arbitro`. Caducidad: la más larga que te ofrezca.
   - Repository access: *Only select repositories* → `Mister-Juego`.
   - Permissions → Repository → **Actions: Read and write**. Nada más.
   - *Generate token* y cópialo.
2. **Script**: abre <https://script.new>, borra lo que haya y pega `reloj/reloj-arbitro.gs`. Guarda.
3. **Guardar el token**: engranaje *Configuración del proyecto* → *Propiedades del script* →
   añadir `GITHUB_TOKEN` con el token copiado. No lo pegues en el código ni en ningún chat.
4. **Arrancar**: en el editor elige la función `encender`, pulsa *Ejecutar* y acepta los permisos
   (Google avisa de que la app no está verificada: es tu propio script).

Comprobar: en *Ejecuciones* sale `tic` cada 10 minutos sin errores.

## Apagar

Ejecuta `apagar`. Para quitarlo del todo, borra además el token en GitHub.

## A tener en cuenta

- El token permite manejar los workflows de este repo (lanzarlos, cancelarlos, desactivarlos),
  no cambiar el código. Si se filtra, bórralo en GitHub.
- Si el token caduca o GitHub rechaza la llamada, Google te manda un correo.
- Si GitHub cae entero (no solo los horarios), este reloj tampoco puede lanzar nada.
