import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createApp } from '../src/server.mjs';
import { getScenario } from '../public/lib/scenarios.mjs';
import { fakeProvider } from './fixtures.mjs';

async function withServer(fn) {
  const c=getScenario('camille'),app=createApp({provider:fakeProvider(c)});
  await app.listen(0);
  try{await fn('http://127.0.0.1:'+app.server.address().port);}
  finally{await app.close();}
}
const post=(url,body)=>fetch(url,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)});

test('HTTP : interface, module ESM et santé disponibles', async()=>withServer(async url=>{
  const html=await fetch(url);
  assert.equal(html.status,200);
  assert.match(await html.text(),/Patrimoine Lab/);
  assert.match((await fetch(url+'/lib/engine.mjs')).headers.get('content-type'),/javascript/);
  assert.equal((await (await fetch(url+'/api/health')).json()).service,'patrimoine-lab');
}));
test('HTTP : simulation et calcul peuvent être appelés séparément',async()=>withServer(async url=>{
  const client=await (await post(url+'/api/simulate',{seed:'API-test'})).json();
  const response=await post(url+'/api/profile',{client});
  assert.equal(response.status,200);
  assert.equal((await response.json()).clientId,client.id);
}));
test('HTTP : données incomplètes, mauvaise origine et type refusés',async()=>withServer(async url=>{
  assert.equal((await post(url+'/api/profile',{client:getScenario('incomplet')})).status,422);
  assert.equal((await fetch(url+'/api/profile',{method:'POST',headers:{Origin:'https://example.com','Content-Type':'application/json'},body:'{}'})).status,403);
  assert.equal((await fetch(url+'/api/profile',{method:'POST',body:'{}'})).status,415);
}));
test('HTTP : code serveur et fichiers hors public non exposés',async()=>withServer(async url=>{
  assert.equal((await fetch(url+'/src/server.mjs')).status,404);
  assert.equal((await fetch(url+'/.env')).status,403);
}));
test('HTTP : parcours asynchrone complet avec doublure technique',async()=>withServer(async url=>{
  const response=await post(url+'/api/runs',{client:getScenario('camille')});
  assert.equal(response.status,202);
  const {id}=await response.json();
  let job;
  for(let i=0;i<20;i++){
    job=await (await fetch(url+'/api/runs/'+id)).json();
    if(job.status!=='running') break;
    await new Promise(r=>setTimeout(r,10));
  }
  assert.equal(job.status,'complete');
  assert.equal(job.steps.length,6);
  assert.equal(job.result.model,'test-double-not-a-language-model');
  assert.equal('controller' in job,false);
  assert.match(job.inputHash,/^[a-f0-9]{64}$/);
}));
