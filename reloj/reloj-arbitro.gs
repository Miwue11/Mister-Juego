// Reloj externo del árbitro (plan B). Va en Google Apps Script, no en la web ni en Actions.
// Cada 10 minutos mira cuándo empezó la última pasada de arbitro.yml y, si GitHub lleva
// un rato sin lanzar ninguna, la lanza. Mientras GitHub cumpla, no hace nada.
// Encender y apagar: docs/RELOJ-EXTERNO.md. El token NUNCA se escribe en este archivo.

const FLUJO = "https://api.github.com/repos/Miwue11/Mister-Juego/actions/workflows/arbitro.yml";
const MARGEN_MIN = 15;   // sin pasadas en este tiempo = GitHub va tarde
const GUARDIA_MIN = "8"; // minutos que la pasada se queda vigilando (menos que el intervalo)

// Enciende el reloj: ejecutar una vez desde el editor.
function encender() {
  apagar();
  ScriptApp.newTrigger("tic").timeBased().everyMinutes(10).create();
  tic();
}

// Apaga el reloj: quita sus disparadores.
function apagar() {
  ScriptApp.getProjectTriggers()
    .filter(d => d.getHandlerFunction() === "tic")
    .forEach(d => ScriptApp.deleteTrigger(d));
}

// Una vuelta del reloj.
function tic() {
  if (haceFalta(ultimaPasada(), Date.now())) lanzar();
}

// ¿La última pasada es demasiado vieja?
function haceFalta(ultima, ahora) {
  return ahora - ultima >= MARGEN_MIN * 60000;
}

// Hora (ms) en la que se creó la última pasada; 0 si no hay ninguna.
function ultimaPasada() {
  const pasada = JSON.parse(pedir("/runs?per_page=1", {}).getContentText()).workflow_runs[0];
  return pasada ? Date.parse(pasada.created_at) : 0;
}

// Pide a GitHub una pasada nueva.
function lanzar() {
  pedir("/dispatches", {
    method: "post",
    contentType: "application/json",
    payload: JSON.stringify({ ref: "main", inputs: { guardia: GUARDIA_MIN } }),
  });
}

// Llamada a la API de GitHub. Si falla, lanza error y Google avisa por correo.
function pedir(ruta, opciones) {
  const token = PropertiesService.getScriptProperties().getProperty("GITHUB_TOKEN");
  if (!token) throw new Error("Falta la propiedad GITHUB_TOKEN");
  const respuesta = UrlFetchApp.fetch(FLUJO + ruta, Object.assign({
    headers: { Authorization: "Bearer " + token, Accept: "application/vnd.github+json" },
    muteHttpExceptions: true,
  }, opciones));
  const codigo = respuesta.getResponseCode();
  if (codigo >= 300) throw new Error("GitHub respondió " + codigo);
  return respuesta;
}
