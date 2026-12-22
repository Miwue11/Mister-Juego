// Pruebas del registro público (sync/lib/registro.mjs): ni códigos de liga, ni nombres, ni rutas de Firestore.
import { test } from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { readdirSync, readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { aliasLiga, limpiar, taparNombres } from "../lib/registro.mjs";

const RAIZ = new URL("../../", import.meta.url);
const archivos = (carpeta, ext) => readdirSync(new URL(carpeta, RAIZ), { recursive: true }).map(String)
  .filter(f => f.endsWith(ext) && !f.includes("node_modules") && !f.includes(".test.")).map(f => carpeta + f);

test("aliasLiga: cada liga tiene un número fijo que no sale del código", () => {
  assert.equal(aliasLiga("ABC123"), "liga 1");
  assert.equal(aliasLiga("XYZ789"), "liga 2");
  assert.equal(aliasLiga("ABC123"), "liga 1");
});

test("limpiar: tapa códigos, nombres completos y rutas de Firestore, y deja el resto", () => {
  aliasLiga("ABC123");
  taparNombres("Ana", "Ana María", "7", undefined);
  assert.equal(limpiar("[ABC123] ERROR"), "[liga 1] ERROR");
  assert.equal(limpiar("Puja de Ana María y de Ana"), "Puja de (nombre) y de (nombre)");
  assert.equal(limpiar("Anabel, 7 jugadores"), "Anabel, 7 jugadores");
  assert.equal(limpiar("No document to update: projects/p/databases/(default)/documents/ligas/QQQ111/juegoEquipos/José Luis"), "No document to update: projects/p/databases/(default)/documents/…");
  assert.equal(limpiar("Jornada 17: alineaciones fijadas (5 equipos)"), "Jornada 17: alineaciones fijadas (5 equipos)");
});

// Ejecuta un trozo de código con el registro protegido, como hace initDb.
function ejecutar(codigo) {
  const lib = new URL("sync/lib/registro.mjs", RAIZ).href;
  const r = spawnSync(process.execPath, ["--input-type=module", "-e", `import { aliasLiga, protegerRegistro, taparNombres } from "${lib}"; protegerRegistro(); protegerRegistro(); aliasLiga("ABC123"); taparNombres("Beto"); ${codigo}`], { encoding: "utf8" });
  return { ...r, todo: r.stdout + r.stderr };
}

test("protegerRegistro: limpia la consola entera, también objetos y errores", () => {
  const r = ejecutar(`console.log("Cierre", { Beto: 54 }); console.warn("%s listo", "ABC123"); console.error(new Error("ligas/ABC123/juegoSaldos/Beto"));`);
  assert.doesNotMatch(r.todo, /ABC123|Beto/);
  assert.match(r.todo, /Cierre/);
  assert.match(r.todo, /liga 1 listo/);
  assert.equal(r.status, 0);
});

test("protegerRegistro: un error sin capturar sale limpio y termina en fallo", () => {
  for (const lanzar of [`throw new Error("ABC123 Beto")`, `Promise.reject(new Error("ABC123 Beto"))`, `await Promise.reject(new Error("ABC123 Beto"))`]) {
    const r = ejecutar(lanzar);
    assert.doesNotMatch(r.stdout + r.stderr.replaceAll(lanzar, ""), /ABC123|Beto/, lanzar);
    assert.equal(r.status, 1, lanzar);
  }
});

test("los mensajes del árbitro no interpolan códigos, nombres ni puntos por persona", () => {
  const malos = /\$\{(codigo|c|m|n|l\.id|d\.id|o\.(de|a)|p\.titulo|f\.cesion\.a|JSON\.stringify\(puntos\)|admins\.join[^}]*|[^}]*\.nombre[^}]*)\}/;
  const casos = [];
  for (const f of [...archivos("sync/arbitro/", ".mjs"), ...archivos("sync/lib/", ".mjs"), "sync/arbitro.mjs", "sync/borrar-ligas.mjs", "sync/opcion.mjs", "sync/cambiar-codigos.mjs", "sync/seguridad/reglas.mjs"])
    readFileSync(new URL(f, RAIZ), "utf8").split("\n").forEach((linea, i) => {
      const mensaje = linea.match(/(?:\blog|console\.\w+)\((.*)/)?.[1];
      const sospecha = mensaje?.match(malos)?.[0];
      if (sospecha && !(sospecha === "${n}" && /Jornada \$\{n\}|jornada \$\{n\}/.test(mensaje))) casos.push(`${f}:${i + 1} ${sospecha}`);
    });
  assert.deepEqual(casos, []);
});

test("los workflows que piden una liga tapan su código antes de nada y no traen ninguno escrito", () => {
  for (const f of archivos(".github/workflows/", ".yml")) {
    const y = readFileSync(new URL(f, RAIZ), "utf8");
    if (!/inputs\.ligas?\b/.test(y)) continue;
    assert.match(y, /steps:\n\s+- name: Tapar el código de la liga/, fileURLToPath(new URL(f, RAIZ)));
    assert.doesNotMatch(y, /default: "[A-Z0-9]{6}"/, f);
  }
});
