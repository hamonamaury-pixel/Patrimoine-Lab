import { mkdir, writeFile } from 'node:fs/promises';
import { getScenario, SCENARIOS } from '../public/lib/scenarios.mjs';
import { createOllamaProvider, runCommittee } from '../src/agents.mjs';

const args=process.argv.slice(2);
const option=(name,fallback)=>args.includes(name)?args[args.indexOf(name)+1]:fallback;
const runs=Number(option('--runs','1'));
const scenario=option('--scenario','camille');
if(!Number.isInteger(runs)||runs<1||runs>20) throw new Error('--runs doit être un entier de 1 à 20.');
if(!SCENARIOS.some(c=>c.id===scenario)) throw new Error('Scénario inconnu : '+scenario);
const client=getScenario(scenario);
const provider=createOllamaProvider({model:process.env.OLLAMA_MODEL||undefined});
const health=await provider.health();
if(!health.available) throw new Error(health.message);
const directory=new URL('../reports/evaluation-'+Date.now()+'/',import.meta.url);
await mkdir(directory,{recursive:true});
const results=[];
for(let i=0;i<runs;i++){
  console.log('Parcours réel '+(i+1)+'/'+runs+' · '+scenario+' · '+provider.model);
  const start=Date.now();
  try{
    const committee=await runCommittee(client,provider,{
      onProgress:step=>console.log(step.state+' · '+step.name)
    });
    const report={schemaVersion:'1.0',mode:'ollama-local',client,decision:committee.decision,committee};
    await writeFile(new URL('run-'+(i+1)+'.json',directory),JSON.stringify(report,null,2)+'\n');
    const signature=JSON.stringify(committee.synthesis.data.proposals
      .map(p=>({goalId:p.goalId,profile:p.profile})).sort((a,b)=>a.goalId.localeCompare(b.goalId)));
    results.push({run:i+1,ok:true,elapsedMs:committee.elapsedMs,signature,
      disagreementsWithRules:committee.disagreements,
      reviewRequired:committee.reviewRequired,
      generatedTokens:[committee.actor,...committee.analysts,committee.critic,committee.synthesis]
        .reduce((sum,r)=>sum+(r.tokens||0),0)});
  }catch(error){
    results.push({run:i+1,ok:false,elapsedMs:Date.now()-start,error:error.message});
    console.error('Échec conservé dans les résultats : '+error.message);
  }
}
const successes=results.filter(r=>r.ok);
const reference=successes[0]?.signature;
const summary={
  scenario,model:provider.model,modelDigest:health.modelDigest,runs,
  succeeded:successes.length,failed:runs-successes.length,
  identicalToFirstSuccessfulProposal:successes.filter(r=>r.signature===reference).length,
  agreeingWithRules:successes.filter(r=>r.disagreementsWithRules.length===0).length,
  results,
  interpretation:[
    'Concordance avec le barème du projet, pas précision par rapport à une vérité CFA.',
    'La signature compare les étiquettes par objectif, pas tout le texte.',
    'Un seul essai réussi ne mesure pas la stabilité.',
    'Le test répète le comité ; il ne compare pas encore un agent seul à budget égal.'
  ]
};
await writeFile(new URL('summary.json',directory),JSON.stringify(summary,null,2)+'\n');
console.log(JSON.stringify(summary,null,2));
console.log('Rapports enregistrés : '+directory.pathname);
if(!successes.length) process.exitCode=1;
