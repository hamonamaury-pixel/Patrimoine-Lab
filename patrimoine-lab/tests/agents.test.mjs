import { test } from 'node:test';
import assert from 'node:assert/strict';
import { getScenario } from '../public/lib/scenarios.mjs';
import { runCommittee, validateAgentOutput, ACTOR_SCHEMA, createOllamaProvider, schemaForClient } from '../src/agents.mjs';
import { fakeProvider } from './fixtures.mjs';

test('six appels : client, trois analystes isolés, critique, synthèse', async () => {
  const c = getScenario('camille'), p = fakeProvider(c), progress = [];
  const r = await runCommittee(c,p,{onProgress:s=>progress.push(s)});
  assert.equal(p.calls.length,6);
  for(const call of p.calls.slice(1,4)) assert.equal('reviews' in JSON.parse(call.user),false);
  assert.equal(JSON.parse(p.calls[4].user).reviews.length,3);
  assert.ok(JSON.parse(p.calls[5].user).objections);
  assert.equal(progress.filter(s=>s.state==='complete').length,6);
  assert.deepEqual(r.disagreements,[]);
  assert.equal(r.reviewRequired,false);
});
test('une divergence IA est conservée sans modifier le calcul', async () => {
  const c=getScenario('sam'),p=fakeProvider(c),original=p.json;
  p.json=async input=>{
    const result=await original(input);
    if(p.calls.length===6) result.data.proposals[0].profile='Dynamique';
    return result;
  };
  const r=await runCommittee(c,p);
  assert.equal(r.decision.goals[0].profile,'Prudent');
  assert.deepEqual(r.disagreements,['transmission']);
  assert.equal(r.reviewRequired,true);
});
test('référence inventée : sortie IA refusée', () => {
  const c=getScenario('camille');
  const value={opening:'Bonjour',exchanges:[0,1,2].map(()=>({question:'Question',answer:'Réponse',factRefs:['assets.invented']}))};
  assert.throws(()=>validateAgentOutput(value,ACTOR_SCHEMA,c),/inconnue/);
});
test('le schéma contraint les références aux faits existants', () => {
  const schema=schemaForClient(ACTOR_SCHEMA,getScenario('camille'));
  assert.ok(schema.properties.exchanges.items.properties.factRefs.items.enum.includes('assets.liquidSavings'));
  assert.equal('enum' in ACTOR_SCHEMA.properties.exchanges.items.properties.factRefs.items,false);
});
test('une objection initiale ne disparaît pas si le rapporteur l’omet', async () => {
  const c=getScenario('alex'),p=fakeProvider(c),original=p.json;
  p.json=async input=>{
    const result=await original(input);
    if(p.calls.length===2) result.data.findings[0].severity='blocking';
    return result;
  };
  const r=await runCommittee(c,p);
  assert.equal(r.reviewRequired,true);
});
test('sortie hors schéma : refus, pas de correction silencieuse', () => {
  assert.throws(()=>validateAgentOutput({opening:'Bonjour'},ACTOR_SCHEMA,getScenario('camille')),/refusée/);
});
test('modèle absent : aucun faux comité de secours', async () => {
  const c=getScenario('camille'),p=fakeProvider(c);
  p.health=async()=>({available:false,message:'Modèle absent'});
  await assert.rejects(()=>runCommittee(c,p),/Modèle absent/);
  assert.equal(p.calls.length,0);
});
test('dossier incomplet : aucun appel IA', async () => {
  const c=getScenario('incomplet'),p=fakeProvider(c);
  await assert.rejects(()=>runCommittee(c,p),/Dossier incomplet/);
  assert.equal(p.calls.length,0);
});
test('connecteur : seuls le serveur local et les modèles locaux prévus sont autorisés', () => {
  assert.throws(()=>createOllamaProvider({baseURL:'https://example.com'}),/local/);
  assert.throws(()=>createOllamaProvider({model:'gpt-oss:120b-cloud'}),/cloud/);
});
test('connecteur Ollama : format structuré, think false, paramètres figés', async () => {
  let payload;
  const p=createOllamaProvider({fetchImpl:async(url,options)=>{
    payload=JSON.parse(options.body);
    return new Response(JSON.stringify({message:{content:'{"ok":true}'},eval_count:5}),{status:200});
  }});
  const r=await p.json({system:'Test',user:'Test',schema:{type:'object'}});
  assert.equal(payload.stream,false);
  assert.equal(payload.think,false);
  assert.equal(payload.options.temperature,0);
  assert.deepEqual(payload.format,{type:'object'});
  assert.equal(r.data.ok,true);
});
test('connecteur : JSON tronqué refusé explicitement', async () => {
  const p=createOllamaProvider({fetchImpl:async()=>new Response(JSON.stringify({message:{content:'{'}}),{status:200})});
  await assert.rejects(()=>p.json({system:'',user:'',schema:{}}),/JSON complet/);
});
