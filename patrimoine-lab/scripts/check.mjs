import { readFile, access } from 'node:fs/promises';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { SCENARIOS } from '../public/lib/scenarios.mjs';
import { evaluateClient } from '../public/lib/engine.mjs';
const root = fileURLToPath(new URL('../', import.meta.url));
for (const file of ['src/server.mjs','src/agents.mjs','public/app.mjs','public/lib/engine.mjs','public/lib/scenarios.mjs']) {
  const result = spawnSync(process.execPath, ['--check', file], { cwd: root, encoding:'utf8' });
  if(result.status!==0) throw new Error(result.stderr);
}
const html=await readFile(new URL('../public/index.html',import.meta.url),'utf8');
for(const [,value] of html.matchAll(/(?:src|href)="(\.\/[^"#]+)"/g))
  await access(new URL('../public/'+value.slice(2),import.meta.url));
for(const c of SCENARIOS) {
  const r=evaluateClient(c);
  if(!r.status || !r.ruleVersion) throw new Error('Rapport incomplet : '+c.id);
}
console.log('Syntaxe, fichiers de l’interface et rapports des six scénarios : OK.');
console.log('Ce contrôle n’exécute pas de modèle IA.');
