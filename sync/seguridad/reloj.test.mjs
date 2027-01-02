// Pruebas del reloj externo del árbitro: se carga el script de Apps Script con Google simulado.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const codigo = readFileSync(new URL("../../reloj/reloj-arbitro.gs", import.meta.url), "utf8");

// Un reloj con la última pasada de todos los flujos hace `minutos` y las llamadas que haga.
function reloj({ minutos, token = "x", estado = () => 200 }) {
  const llamadas = [];
  const UrlFetchApp = { fetch: (url, op) => {
    llamadas.push({ url, op });
    const pasada = { created_at: new Date(Date.now() - minutos * 60000).toISOString() };
    return { getResponseCode: () => estado(url), getContentText: () => JSON.stringify({ workflow_runs: [pasada] }) };
  } };
  const PropertiesService = { getScriptProperties: () => ({ getProperty: () => token }) };
  const { tic } = new Function("UrlFetchApp", "PropertiesService", `${codigo}; return { tic };`)(UrlFetchApp, PropertiesService);
  const lanzados = () => llamadas.filter(l => l.url.endsWith("/dispatches"));
  return { tic, lanzados };
}

const archivo = l => l.url.split("/").at(-2);

test("con pasadas recientes no lanza nada", () => {
  const r = reloj({ minutos: 2 });
  r.tic();
  assert.equal(r.lanzados().length, 0);
});

test("cada flujo tiene su margen", () => {
  const r = reloj({ minutos: 10 });
  r.tic();
  assert.deepEqual(r.lanzados().map(archivo), ["sync-jornada.yml"]);
});

test("si GitHub va tarde, lanza los tres en main y el árbitro con guardia", () => {
  const r = reloj({ minutos: 300 });
  r.tic();
  assert.deepEqual(r.lanzados().map(archivo), ["arbitro.yml", "sync-jornada.yml", "sync-mister.yml"]);
  assert.deepEqual(JSON.parse(r.lanzados()[0].op.payload), { ref: "main", inputs: { guardia: "8" } });
});

test("sin token o con respuesta de error, falla a la vista", () => {
  assert.throws(() => reloj({ minutos: 40, token: null }).tic(), /GITHUB_TOKEN/);
  assert.throws(() => reloj({ minutos: 40, estado: () => 401 }).tic(), /401/);
});

test("un flujo sin permiso no frena a los demás", () => {
  const r = reloj({ minutos: 300, estado: url => url.includes("/Mister/") ? 403 : 200 });
  assert.throws(() => r.tic(), /sync-jornada\.yml: GitHub respondió 403/);
  assert.deepEqual(r.lanzados().map(archivo), ["arbitro.yml"]);
});
