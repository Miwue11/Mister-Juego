// Pruebas del reloj externo del árbitro: se carga el script de Apps Script con Google simulado.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const codigo = readFileSync(new URL("../../reloj/reloj-arbitro.gs", import.meta.url), "utf8");

// Un reloj con la última pasada hace `minutos` y las llamadas que haga.
function reloj({ minutos, token = "x", estado = 200 }) {
  const llamadas = [];
  const UrlFetchApp = { fetch: (url, op) => {
    llamadas.push({ url, op });
    const pasada = { created_at: new Date(Date.now() - minutos * 60000).toISOString() };
    return { getResponseCode: () => estado, getContentText: () => JSON.stringify({ workflow_runs: [pasada] }) };
  } };
  const PropertiesService = { getScriptProperties: () => ({ getProperty: () => token }) };
  const { tic } = new Function("UrlFetchApp", "PropertiesService", `${codigo}; return { tic };`)(UrlFetchApp, PropertiesService);
  return { tic, llamadas };
}

test("con una pasada reciente no lanza nada", () => {
  const r = reloj({ minutos: 5 });
  r.tic();
  assert.equal(r.llamadas.length, 1);
});

test("si GitHub va tarde, lanza el árbitro en main con guardia", () => {
  const r = reloj({ minutos: 40 });
  r.tic();
  assert.match(r.llamadas[1].url, /arbitro\.yml\/dispatches$/);
  assert.deepEqual(JSON.parse(r.llamadas[1].op.payload), { ref: "main", inputs: { guardia: "8" } });
});

test("sin token o con respuesta de error, falla a la vista", () => {
  assert.throws(() => reloj({ minutos: 40, token: null }).tic(), /GITHUB_TOKEN/);
  assert.throws(() => reloj({ minutos: 40, estado: 401 }).tic(), /401/);
});
