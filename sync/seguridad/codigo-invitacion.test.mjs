// Pruebas de codigoDeTexto (src/lib/codigoInvitacion.js): sacar el código de liga de lo que se pega.
import { test } from "node:test";
import assert from "node:assert/strict";
import { codigoDeTexto } from "../../src/lib/codigoInvitacion.js";

test("codigoDeTexto: el mensaje entero de la invitación", () => {
  const msg = "Únete a mi liga «Los Cracks» en La Liguilla:\nhttps://miwue11.github.io/Mister-Juego/?i=AbCdEfGh12345678\n\nCódigo: k7p2qx";
  assert.equal(codigoDeTexto(msg), "K7P2QX");
});
test("codigoDeTexto: mensaje nuevo con el código primero", () => {
  const msg = "Únete a mi liga «Los Cracks» en La Liguilla.\n\nCódigo: K7P2QX\n(cópialo y pégalo en «Unirse» dentro de la app)\n\nSi aún no la tienes, entra aquí: https://miwue11.github.io/Mister-Juego/?i=AbCdEfGh12345678";
  assert.equal(codigoDeTexto(msg), "K7P2QX");
});
test("codigoDeTexto: solo el código, con espacios o minúsculas", () => {
  assert.equal(codigoDeTexto(" k7p2qx \n"), "K7P2QX");
  assert.equal(codigoDeTexto("K7P 2QX"), "K7P2QX");
});
test("codigoDeTexto: sin código devuelve vacío", () => {
  assert.equal(codigoDeTexto(""), "");
  assert.equal(codigoDeTexto(null), "");
  assert.equal(codigoDeTexto("hola, ¿quedamos?"), "");
});
