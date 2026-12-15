// Hook PreToolUse de Claude Code: bloquea «git commit» si lo añadido (staged) parece un secreto
// (clave privada, JSON de cuenta de servicio, token de GitHub, cookie/x-auth de Mister)
// o si se intenta subir un archivo de claves (keystore, .env). Solo lee; no escribe nada.
import { execFileSync } from 'node:child_process';

const PATRONES = [
  [/-----BEGIN (RSA |EC |OPENSSH )?PRIVATE KEY-----/, 'clave privada'],
  [/"type"\s*:\s*"service_account"/, 'JSON de cuenta de servicio'],
  [/gh[pousr]_[A-Za-z0-9]{30,}/, 'token de GitHub'],
  [/github_pat_[A-Za-z0-9_]{30,}/, 'token de GitHub'],
  [/x-auth\s*[:=]\s*['"]?[A-Za-z0-9._-]{20,}/i, 'x-auth de Mister'],
  [/cookie\s*[:=]\s*['"][^'"]{40,}['"]/i, 'cookie de Mister'],
];
const ARCHIVOS = /(^|\/)(\.env(\..*)?|.*\.(jks|keystore|p12|pem)|.*service-?account.*\.json)$/i;

// Si el comando de Bash no es un commit, no hay nada que vigilar.
function esCommit(entrada) {
  return /\bgit\s+(-\S+\s+)*commit\b/.test(entrada?.tool_input?.command ?? '');
}

function git(...args) {
  return execFileSync('git', args, { encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 });
}

// Motivos (sin mostrar el valor) por los que lo staged no debe subirse.
function motivos() {
  const lista = [];
  for (const f of git('diff', '--cached', '--name-only').split('\n').filter(Boolean)) {
    if (ARCHIVOS.test(f)) lista.push(`archivo sensible: ${f}`);
  }
  const anadidas = git('diff', '--cached', '-U0').split('\n').filter((l) => l.startsWith('+') && !l.startsWith('+++'));
  for (const [re, nombre] of PATRONES) {
    if (anadidas.some((l) => re.test(l))) lista.push(`parece ${nombre}`);
  }
  return lista;
}

function main(texto) {
  let entrada;
  try { entrada = JSON.parse(texto); } catch { return 0; }
  if (!esCommit(entrada)) return 0;
  let lista;
  try { lista = motivos(); } catch { return 0; }
  if (!lista.length) return 0;
  console.error(`Commit bloqueado por seguridad: ${lista.join('; ')}. Quítalo del commit (git restore --staged) y revisa.`);
  return 2;
}

let datos = '';
process.stdin.on('data', (d) => (datos += d));
process.stdin.on('end', () => process.exit(main(datos)));
