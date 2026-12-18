// Comprueba en src/ las reglas de DESIGN.md que se pueden mirar con una búsqueda: sin emojis, sin sombras,
// radios solo de 12 y 8 px, nombres de futbolistas con nombreCorto() y selectores CSS definidos en más de
// una hoja (fuera de @media), que hacen frágil la cascada. Sin dependencias.
// Uso: node scripts/comprobar-diseno.mjs [--lista] [--actualizar]
//  - sin opciones: falla solo si algún contador SUPERA el de scripts/diseno-base.json (los casos viejos se van arreglando).
//  - --lista: muestra cada caso con archivo y línea.   - --actualizar: guarda los contadores actuales como base.
import { readdirSync, readFileSync, writeFileSync, existsSync } from "node:fs";
import { join, relative } from "node:path";
import { fileURLToPath } from "node:url";

const RAIZ = join(fileURLToPath(new URL(".", import.meta.url)), "..");
const BASE = join(RAIZ, "scripts", "diseno-base.json");
const RADIOS_OK = new Set(["12px", "8px", "50%", "999px", "99px", "0", "inherit"]); // 50% y píldora no son un radio de caja

// Todos los archivos de src/ con la extensión pedida.
function archivos(dir, exts) {
  return readdirSync(dir, { withFileTypes: true }).flatMap(e => {
    const ruta = join(dir, e.name);
    if (e.isDirectory()) return archivos(ruta, exts);
    return exts.some(x => e.name.endsWith(x)) ? [ruta] : [];
  });
}

// Líneas de un archivo como { ruta, n, texto }.
function lineas(ruta) {
  return readFileSync(ruta, "utf8").split("\n").map((texto, i) => ({ ruta: relative(RAIZ, ruta), n: i + 1, texto }));
}

// Parte "a, b" por las comas que no están dentro de paréntesis.
function capas(valor) {
  const out = []; let prof = 0, ini = 0;
  for (let i = 0; i < valor.length; i++) {
    if (valor[i] === "(") prof++;
    else if (valor[i] === ")") prof--;
    else if (valor[i] === "," && !prof) { out.push(valor.slice(ini, i)); ini = i + 1; }
  }
  return [...out, valor.slice(ini)];
}

// Una capa de sombra es "de verdad" si difumina; los anillos (0 0 0 Npx) e inset sin blur hacen de borde.
function difumina(capa) {
  const nums = capa.replace(/rgba?\([^)]*\)|color-mix\(.*\)|var\([^)]*\)|#[0-9a-f]+|inset/gi, " ").match(/-?\d*\.?\d+(px)?/g) || [];
  return nums.length >= 3 && parseFloat(nums[2]) !== 0;
}

const reglas = {
  emojis: {
    titulo: "Emojis",
    ext: [".jsx", ".js", ".css"],
    casos: l => (/[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}\u{2B50}\u{2B06}\u{2B07}]/u.test(l.texto) ? [1] : []),
  },
  sombras: {
    titulo: "Sombras",
    ext: [".css", ".jsx"],
    casos: l => {
      const out = [];
      for (const m of l.texto.matchAll(/(box-shadow|boxShadow)\s*:\s*([^;}]+)/g)) if (capas(m[2]).some(difumina)) out.push(1);
      if (/text-shadow\s*:|drop-shadow\(/.test(l.texto)) out.push(1);
      return out;
    },
  },
  radios: {
    titulo: "Radios distintos de 12 y 8 px",
    ext: [".css", ".jsx"],
    casos: l => [...l.texto.matchAll(/border-radius\s*:\s*([^;}]+)/g)]
      .flatMap(m => m[1].trim().split(/\s+/)).filter(v => !RADIOS_OK.has(v.replace(/!important/, ""))),
  },
  nombres: {
    titulo: "Nombre de futbolista sin nombreCorto()",
    ext: [".jsx"],
    casos: l => l.ruta.endsWith("liga/Tema.jsx") ? [] /* ahí «p» es una paleta */ : [...l.texto.matchAll(/(?<![=\w$])\{\s*(p|mejor|jug|jugador)\.(n|nombre)\b[^}]*\}/g)],
  },
};

// Quita comentarios y bloques @… { … } (media queries, keyframes, font-face) de una hoja CSS.
function sinArroba(css) {
  let t = css.replace(/\/\*[\s\S]*?\*\//g, ""), out = "", i = 0;
  while (i < t.length) {
    if (t[i] === "@") {
      const abre = t.indexOf("{", i), punto = t.indexOf(";", i);
      if (punto !== -1 && (abre === -1 || punto < abre)) { i = punto + 1; continue; }   // @import …;
      let prof = 0, k = abre;
      for (; k < t.length; k++) { if (t[k] === "{") prof++; else if (t[k] === "}" && !--prof) break; }
      i = k + 1; continue;
    }
    out += t[i++];
  }
  return out;
}

// Selectores de primer nivel de una hoja (uno por cada coma), normalizados.
const selectoresDe = css => sinArroba(css).split("}").flatMap(b => (b.includes("{") ? b.split("{")[0].split(",") : []))
  .map(x => x.trim().replace(/\s+/g, " ")).filter(Boolean);

// Selectores que aparecen en más de una hoja: «selector (hoja1, hoja2)».
function repetidos(hojas) {
  const donde = new Map();
  for (const f of hojas) for (const sel of new Set(selectoresDe(readFileSync(f, "utf8")))) donde.set(sel, [...(donde.get(sel) || []), relative(RAIZ, f)]);
  return [...donde].filter(([, fs]) => fs.length > 1).map(([sel, fs]) => `${sel} (${fs.join(", ")})`);
}
const TITULO_REPETIDOS = "Selectores CSS en más de una hoja";

// Cuenta y localiza los casos de cada regla.
function medir() {
  const todos = archivos(join(RAIZ, "src"), [".jsx", ".js", ".css"]);
  const res = {};
  for (const [id, r] of Object.entries(reglas)) {
    res[id] = todos.filter(f => r.ext.some(x => f.endsWith(x))).flatMap(f => lineas(f).flatMap(l => r.casos(l).map(() => `${l.ruta}:${l.n}`)));
  }
  res.repetidos = repetidos(todos.filter(f => f.endsWith(".css")));
  return res;
}

const args = process.argv.slice(2);
const res = medir();
const cuentas = Object.fromEntries(Object.entries(res).map(([k, v]) => [k, v.length]));

if (args.includes("--actualizar")) {
  writeFileSync(BASE, JSON.stringify(cuentas, null, 2) + "\n");
  console.log("Base guardada:", cuentas);
  process.exit(0);
}

const base = existsSync(BASE) ? JSON.parse(readFileSync(BASE, "utf8")) : {};
let mal = false;
for (const [id, r] of [...Object.entries(reglas), ["repetidos", { titulo: TITULO_REPETIDOS }]]) {
  const tope = base[id] ?? 0;
  const sube = cuentas[id] > tope;
  if (sube) mal = true;
  console.log(`${sube ? "✗" : "✓"} ${r.titulo}: ${cuentas[id]} (tope ${tope})`);
  if (args.includes("--lista") || sube) res[id].forEach(c => console.log("    " + c));
}
if (mal) console.log("\nHay más casos que en la base: corrígelos (DESIGN.md) o, si es a propósito, actualiza con --actualizar.");
process.exit(mal ? 1 : 0);
