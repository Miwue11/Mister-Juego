// Pruebas de la cuenta atrás del PIN (src/lib/esperaPin.js).
import { test } from "node:test";
import assert from "node:assert/strict";
import { ESPERA_PIN_MS, segundosQueQuedan } from "../../src/lib/esperaPin.js";

test("segundosQueQuedan: redondea hacia arriba y llega a 0", () => {
  assert.equal(segundosQueQuedan(1000 + ESPERA_PIN_MS, 1000), 20);
  assert.equal(segundosQueQuedan(2001, 1000), 2);
  assert.equal(segundosQueQuedan(1000, 1000), 0);
  assert.equal(segundosQueQuedan(500, 1000), 0);
});

test("segundosQueQuedan: sin espera guardada o con el reloj cambiado", () => {
  assert.equal(segundosQueQuedan(null, 1000), 0);
  assert.equal(segundosQueQuedan("x", 1000), 0);
  assert.equal(segundosQueQuedan(1e12, 0), 20);
});
