# Skills de terceros (copiadas el 1-ene-2027)

Si chocan con CLAUDE.md o DESIGN.md, mandan CLAUDE.md y DESIGN.md.

| Skill | Origen | Commit | Licencia |
|---|---|---|---|
| find-skills | vercel-labs/skills | d39719a | MIT |
| firebase-security-rules-auditor | firebase/agent-skills | 0cda37b | Apache-2.0 |
| react-best-practices | vercel-labs/agent-skills | 18e8440 | MIT |
| systematic-debugging | obra/superpowers | 522986d | MIT |
| webapp-testing | anthropics/skills | 719bc4d | Apache-2.0 |

En la nube, find-skills busca con: `NODE_USE_ENV_PROXY=1 npx -y skills find <texto>`.

- Cambios propios: `systematic-debugging/find-polluter.sh` usa `node --test`; `webapp-testing/scripts/with_server.py` cierra los servidores enteros y guarda su salida en un archivo.
- webapp-testing trae ejemplos en Python, que en la nube no tiene Playwright: usa el de Node (`require('playwright')`). Probar siempre con el emulador y datos inventados.
