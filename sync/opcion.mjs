// Cambia una opción de una liga a mano (lo lanza el workflow «Cambiar opción de liga»).
// Uso: node opcion.mjs CODIGO clave valor
import { initDb } from "./lib/firebase.mjs";
import { OPCIONES } from "../shared/reglas.js";

const [codigo, clave, crudo] = process.argv.slice(2);
const op = OPCIONES[clave];
if (!/^[A-Z0-9]{6}$/.test(codigo || "")) throw new Error("Código de liga no válido");
if (!op) throw new Error(`Opción desconocida: ${clave}. Válidas: ${Object.keys(OPCIONES).join(", ")}`);
let valor;
if (op.tipo === "bool") {
  if (!["si", "sí", "no", "true", "false"].includes(String(crudo).toLowerCase())) throw new Error("Valor: si / no");
  valor = ["si", "sí", "true"].includes(String(crudo).toLowerCase());
} else if (op.tipo === "sel") {
  if (!(crudo in op.valores)) throw new Error(`Valor: ${Object.keys(op.valores).join(" / ")}`);
  valor = crudo;
} else {
  valor = Math.max(op.min, Math.min(op.max, Number(crudo)));
  if (!Number.isFinite(valor)) throw new Error("Valor numérico no válido");
}

const db = initDb();
const ref = db.doc(`ligas/${codigo}/juego/config`);
const antes = (await ref.get()).data();
if (!antes) throw new Error(`No existe la liga ${codigo}`);
const campo = antes.estado === "activa" ? { [clave]: valor } : { opciones: { [clave]: valor } };
await ref.set(campo, { merge: true });
console.log(`Liga ${codigo}: ${op.label} → ${JSON.stringify(valor)} (antes ${JSON.stringify(antes.estado === "activa" ? antes[clave] : antes.opciones?.[clave])})`);
process.exit(0);
