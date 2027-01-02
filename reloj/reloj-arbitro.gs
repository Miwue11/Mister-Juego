// Reloj externo de La Liguilla (plan B). Se pega en Google Apps Script, no en la web ni en Actions.
// Cada 5 minutos mira cuándo empezó la última pasada de cada flujo y, si GitHub lleva
// un rato sin lanzarlo, lo lanza. Mientras GitHub cumpla, no hace nada.
// Encender y apagar: docs/RELOJ-EXTERNO.md. El token NUNCA se escribe en este archivo.

const GITHUB = "https://api.github.com/repos/Miwue11/";
// margen: minutos sin pasadas para dar a GitHub por retrasado.
const FLUJOS = [
  // guardia: minutos que la pasada del árbitro se queda vigilando (menos que el intervalo).
  { ruta: "Mister-Juego/actions/workflows/arbitro.yml", margen: 15, inputs: { guardia: "8" } },
  { ruta: "Mister/actions/workflows/sync-jornada.yml", margen: 4 },   // puntos en directo
  { ruta: "Mister/actions/workflows/sync-mister.yml", margen: 200 },  // jugadores y valores (cada 3 h)
];

// Enciende el reloj: ejecutar una vez desde el editor.
function encender() {
  apagar();
  ScriptApp.newTrigger("tic").timeBased().everyMinutes(5).create();
  tic();
}

// Apaga el reloj: quita sus disparadores.
function apagar() {
  ScriptApp.getProjectTriggers()
    .filter(d => d.getHandlerFunction() === "tic")
    .forEach(d => ScriptApp.deleteTrigger(d));
}

// Una vuelta del reloj. Si un flujo falla, sigue con los demás y avisa al final.
function tic() {
  const fallos = [];
  FLUJOS.forEach(flujo => {
    try { revisar(flujo); } catch (e) { fallos.push(flujo.ruta.split("/").pop() + ": " + e.message); }
  });
  if (fallos.length) throw new Error(fallos.join(" · "));
}

// Lanza el flujo si su última pasada es demasiado vieja.
function revisar(flujo) {
  if (haceFalta(ultimaPasada(flujo), Date.now(), flujo.margen)) lanzar(flujo);
}

// ¿La última pasada es demasiado vieja?
function haceFalta(ultima, ahora, margen) {
  return ahora - ultima >= margen * 60000;
}

// Hora (ms) en la que se creó la última pasada; 0 si no hay ninguna.
function ultimaPasada(flujo) {
  const pasada = JSON.parse(pedir(flujo.ruta + "/runs?per_page=1", {}).getContentText()).workflow_runs[0];
  return pasada ? Date.parse(pasada.created_at) : 0;
}

// Pide a GitHub una pasada nueva.
function lanzar(flujo) {
  pedir(flujo.ruta + "/dispatches", {
    method: "post",
    contentType: "application/json",
    payload: JSON.stringify({ ref: "main", inputs: flujo.inputs || {} }),
  });
}

// Llamada a la API de GitHub. Si falla, lanza error y Google avisa por correo.
function pedir(ruta, opciones) {
  const token = PropertiesService.getScriptProperties().getProperty("GITHUB_TOKEN");
  if (!token) throw new Error("Falta la propiedad GITHUB_TOKEN");
  const respuesta = UrlFetchApp.fetch(GITHUB + ruta, Object.assign({
    headers: { Authorization: "Bearer " + token, Accept: "application/vnd.github+json" },
    muteHttpExceptions: true,
  }, opciones));
  const codigo = respuesta.getResponseCode();
  if (codigo >= 300) throw new Error("GitHub respondió " + codigo);
  return respuesta;
}
