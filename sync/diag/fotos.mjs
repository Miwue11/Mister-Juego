// Rellena fotos/actual con las fotos de FutbolFantasy de las jornadas indicadas (una vez; luego lo mantiene el árbitro).
import { initDb } from "../lib/firebase.mjs";
import { actualizarFotos } from "../notas.mjs";
const [desde, hasta] = process.argv.slice(2).map(Number);
const db = initDb();
const nums = []; for (let n = desde; n <= hasta; n++) nums.push(n);   // de la más antigua a la más reciente: la foto más nueva pisa a la vieja
console.log("Fotos guardadas:", await actualizarFotos(db, nums));
const d = (await db.doc("fotos/actual").get()).data();
console.log("Total en fotos/actual:", Object.keys(d?.jugadores || {}).length);
process.exit(0);
