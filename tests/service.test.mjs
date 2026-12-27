import test from 'node:test';
import assert from 'node:assert/strict';
import { createMockService } from '../server/ideate-service.ts';
import { approveBrief, previewBrief, assembleProposals, templateProposals, validateBrief, MAX_REQUEST_BYTES, localDraft, validateLocalDraft } from '../demo/core.mjs';
const brief={context:'saas',goal:'lead',friction:'clarity',evidence:'none'};
const approved=approveBrief(previewBrief(brief),true);
// This is ONLY the synthetic test authentication stub, not production authentication.
const auth=request=>request.headers.get('authorization')==='fixture-a'?'a':request.headers.get('authorization')==='fixture-b'?'b':null;
const request=(body=JSON.stringify(approved),authorization='fixture-a',extra={})=>new Request('https://mock.invalid/ideas',{method:'POST',headers:{authorization,'content-type':'application/json'},body,...extra});
const service=(opts={})=>createMockService({ authorize: () => true,authenticate:auth,...opts});
const code=async(res,status,error)=>{assert.equal(res.status,status);assert.deepEqual(await res.json(),{error});assert.equal(res.headers.get('cache-control'),'no-store');};
test('authorized mock returns only validated structured text, not evidence or live AI',async()=>{
 const result=await service()(request());assert.equal(result.status,200);const body=await result.json();
 assert.equal(body.schema,'harrier-ideate-draft/8');assert.equal(body.mode,'server-mock');assert.deepEqual(body.brief,validateBrief(brief));assert.deepEqual(body.ideas,assembleProposals(templateProposals(brief),brief));assert.deepEqual(body.measurement,localDraft(approved).measurement);
 assert.equal(result.headers.get('cache-control'),'no-store');
});
test('auth, method, content type and approved schema fail closed before mock invocation',async()=>{
 let calls=0;const handle=service({mock:()=>{calls++;return [];}});
 await code(await handle(request(undefined,'bad')),401,'UNAUTHORIZED');
 await code(await handle(new Request('https://mock.invalid',{method:'GET'})),405,'METHOD_NOT_ALLOWED');
 await code(await handle(request('a','fixture-a',{headers:{authorization:'fixture-a','content-type':'text/plain'}})),415,'UNSUPPORTED_MEDIA');
 await code(await handle(request(JSON.stringify({...approved,principal:'b'}))),400,'INVALID_REQUEST');
 await code(await handle(request(JSON.stringify({...approved,approved:false}))),400,'INVALID_REQUEST');
 await code(await handle(request('{')),400,'INVALID_REQUEST');assert.equal(calls,0);
});
test('content length and streamed actual body bytes are independently bounded',async()=>{
 let calls=0;const handle=service({mock:()=>{calls++;return [];}});
 await code(await handle(request('a','fixture-a',{headers:{authorization:'fixture-a','content-type':'application/json','content-length':String(MAX_REQUEST_BYTES+1)}})),413,'BODY_TOO_LARGE');
 await code(await handle(request('x'.repeat(MAX_REQUEST_BYTES+1))),413,'BODY_TOO_LARGE');assert.equal(calls,0);
});
test('per-principal and global rate limits use a bounded window; body cannot set identity',async()=>{
 let now=1000;const handle=service({now:()=>now,userLimit:1,globalLimit:2});
 assert.equal((await handle(request())).status,200);await code(await handle(request()),429,'RATE_LIMITED');
 assert.equal((await handle(request(undefined,'fixture-b'))).status,200);await code(await handle(request(undefined,'fixture-b')),429,'RATE_LIMITED');
 now+=60_000;assert.equal((await handle(request())).status,200);
 const bounded=service({principalLimit:1});assert.equal((await bounded(request())).status,200);await code(await bounded(request(undefined,'fixture-b')),429,'RATE_LIMITED');
});
test('provider exceptions and invalid output return sanitized codes',async()=>{
 await code(await service({mock:()=>{throw Error('private credential');}})(request()),502,'MOCK_FAILED');
 await code(await service({mock:()=>[{title:'private raw output'}]})(request()),502,'INVALID_MOCK_OUTPUT');
});
test('timeout holds concurrency slot until uncooperative mock actually settles',async()=>{
 let finish;let started;const entered=new Promise(r=>{started=r;});let signal;
 const handle=service({timeoutMs:20,concurrentLimit:1,mock:(b,s)=>{signal=s;started();return new Promise(r=>{finish=()=>r(templateProposals(b));});}});
 const first=handle(request());await entered;
 await code(await handle(request(undefined,'fixture-b')),503,'BUSY');await code(await first,504,'TIMEOUT');assert.equal(signal.aborted,true);
 await code(await handle(request(undefined,'fixture-b')),503,'BUSY');finish();await new Promise(r=>setImmediate(r));
 const next=handle(request(undefined,'fixture-b'));await new Promise(r=>setImmediate(r));finish();assert.equal((await next).status,200);
});
test('slow body is cancelled at deadline, without invoking a mock',async()=>{
 let cancelled=false,calls=0;const stream=new ReadableStream({pull(){},cancel(){cancelled=true;}});
 const handle=service({timeoutMs:15,mock:()=>{calls++;return [];}});
 await code(await handle(request(stream,'fixture-a',{duplex:'half'})),504,'TIMEOUT');
 assert.equal(cancelled,true);assert.equal(calls,0);
});


test('all 27 mock briefs align with local v3 without impersonating local mode',async()=>{
 const handle=service({globalLimit:40,userLimit:40});
 for(const context of ['ecommerce','saas','content'])for(const goal of ['conversion','engagement','lead'])for(const friction of ['clarity','trust','effort']){
  const input=approveBrief(previewBrief({context,goal,friction,evidence:'none'}),true);
  const r=await handle(request(JSON.stringify(input)));assert.equal(r.status,200);
  const remote=await r.json(),local=localDraft(input);
  // Server text comes from outside the template code, so it must not claim template authorship.
  assert.ok(remote.ideas.every(x=>x.attribution.authoredBy==='external-proposal'&&x.attribution.templateId===null&&x.tailoring===null));
  const unattributed=d=>({...d,mode:'',ideas:d.ideas.map(x=>({...x,attribution:null,tailoring:null,scopeCheck:null}))});
  assert.deepEqual(unattributed(remote),unattributed(local));
  assert.equal(remote.measurement.status,'proposed-unverified');
  assert.throws(()=>validateLocalDraft(remote));
 }
});
test('mock cannot override measurement/evidence and clock failure is sanitized',async()=>{
 await code(await service({mock:b=>({ideas:templateProposals(b),measurement:{status:'verified'}})})(request()),502,'INVALID_MOCK_OUTPUT');
 await code(await service({now:()=>{throw Error('private clock failure');}})(request()),503,'BUSY');
});

test('authenticated account still needs the named capability, with no quota or mock work if refused', async () => {
 let took = 0, calls = 0;
 for (const authorize of [() => false, () => 'true', () => { throw Error('private store failure'); }]) {
  const handle=service({authorize,quota:{take:async()=>{took++;return true;}},mock:b=>{calls++;return templateProposals(b);}});
  await code(await handle(request()),403,'FORBIDDEN');
 }
 assert.equal(took,0);assert.equal(calls,0);
 assert.throws(()=>createMockService({authenticate:auth}),/INVALID_SERVICE_CONFIG/);
});
test('revocation after quota reservation prevents mock dispatch even for a previously authorized principal', async () => {
 let allowed=true, calls=0;const seen=[];
 const handle=service({authorize:async(p,f)=>{seen.push([p,f]);return allowed;},
  quota:{take:async()=>{allowed=false;return true;}}, mock:b=>{calls++;return templateProposals(b);}});
 await code(await handle(request()),403,'FORBIDDEN');
 assert.deepEqual(seen,[['a','liftharrier.ai-drafts'],['a','liftharrier.ai-drafts']]);assert.equal(calls,0);
});
test('a permission check or count that never answers frees its slot at the deadline, and starts nothing later', async () => {
 for (const stuck of ['first check','second check','quota','lookups']) {
  let calls=0,checks=0,hang=true;const release=[];
  const never=()=>new Promise(r=>{release.push(()=>r(true));});
  const handle=service({timeoutMs:20,concurrentLimit:1,openCallsPerPrincipal:2,mock:b=>{calls++;return templateProposals(b);},
   authorize:()=>{checks++;return hang&&((stuck==='first check'&&checks===1)||(stuck==='second check'&&checks===2))?never():true;},
   quota:{take:()=>hang&&stuck==='quota'?never():Promise.resolve(true)},
   lookups:{take:()=>hang&&stuck==='lookups'?never():Promise.resolve(true)}});
  await code(await handle(request()),504,'TIMEOUT');assert.equal(calls,0,stuck);hang=false;
  await new Promise(r=>setImmediate(r));
  assert.equal((await handle(request())).status,200,stuck+' still holds the slot');assert.equal(calls,1);
  // The late yes arrives after the caller was told that time ran out.
  assert.equal(release.length,1);release[0]();await new Promise(r=>setImmediate(r));assert.equal(calls,1,stuck);
 }
});
test('a refused account cannot cause unlimited permission lookups or use up drafts', async () => {
 let now=1000,lookups=0,took=0;
 const handle=service({now:()=>now,authorize:p=>{lookups++;return p==='b';},quota:{take:async()=>{took++;return true;}}});
 for(let i=0;i<20;i++)await code(await handle(request()),403,'FORBIDDEN');
 for(let i=0;i<30;i++)await code(await handle(request()),429,'RATE_LIMITED');
 assert.equal(lookups,20);assert.equal(took,0);
 assert.equal((await handle(request(undefined,'fixture-b'))).status,200);
 now+=60_000;await code(await handle(request()),403,'FORBIDDEN');
});
test('a lookup counter that fails refuses the request, also when it throws directly', async () => {
 let lookups=0;
 for(const take of [()=>{throw Error('private');},async()=>{throw Error('private');}])await code(await service({lookups:{take},authorize:()=>{lookups++;return true;}})(request()),503,'BUSY');
 await code(await service({lookups:{take:async()=>'yes'}})(request()),429,'RATE_LIMITED');
 assert.equal(lookups,0);assert.throws(()=>service({lookups:{}}),/INVALID_SERVICE_CONFIG/);
});
test('a brief that no template fits is told apart from a failure', async () => {
 const brief=previewBrief({context:'saas',goal:'conversion',friction:'effort',evidence:'none'}).brief;brief.details.scope='wording';
 const body=JSON.stringify(approveBrief(previewBrief(brief),true));
 await code(await service()(request(body)),422,'NO_APPLICABLE_TEMPLATE');
 await code(await service({mock:()=>{throw Error('NO_APPLICABLE_TEMPLATE');}})(request(body)),502,'MOCK_FAILED');
});
test('a remote draft says that nobody checked its text against the limit or the problem', async () => {
 const brief=previewBrief({context:'saas',goal:'lead',friction:'effort',evidence:'none'}).brief,proposals=templateProposals(brief);
 brief.details.scope='wording';brief.details.symptom='not-finished';
 const draft=await (await service({mock:()=>proposals})(request(JSON.stringify(approveBrief(previewBrief(brief),true))))).json();
 assert.equal(draft.ideas.length,3);assert.ok(draft.ideas.every(i=>i.scopeCheck.status==='unverified-needs-human-review'));
 assert.equal(draft.context.problemFit.status,'not-assessed');
});
// A dependency that never answers until it is released, counting the calls that are still open.
function hanging(answer=true){
 let hang=true,open=0,started=0,peak=0;const waiting=[];
 return {call:()=>{started++;if(!hang)return Promise.resolve(answer);open++;peak=Math.max(peak,open);return new Promise(r=>waiting.push(()=>{open--;r(answer);}));},
  stats:()=>({started,open,peak}),one:()=>waiting.shift()(),recover:()=>{hang=false;while(waiting.length)waiting.shift()();}};
}
const wiring=(kind,dependency)=>kind==='authorize'?{authorize:dependency.call}:{[kind]:{take:dependency.call}};
const tick=()=>new Promise(r=>setImmediate(r));
test('a dependency that never answers gets a fixed number of calls, however many requests arrive', async () => {
 for(const kind of ['lookups','authorize','quota']){
  const stuck=hanging();let drafts=0;
  const handle=service({timeoutMs:5,authenticate:r=>r.headers.get('authorization')?.slice(-1)??null,concurrentLimit:1,userLimit:100,globalLimit:100,...wiring(kind,stuck),mock:b=>{drafts++;return templateProposals(b);}});
  // One person can hold one open call here, and all people together four.
  await code(await handle(request(undefined,'fixture-a')),504,'TIMEOUT');
  for(let i=0;i<8;i++)await code(await handle(request(undefined,'fixture-a')),503,'BUSY');
  assert.deepEqual(stuck.stats(),{started:1,open:1,peak:1},kind);
  for(const who of ['b','c','d'])await code(await handle(request(undefined,'fixture-'+who)),504,'TIMEOUT');
  for(const who of ['e','f','a','b'])await code(await handle(request(undefined,'fixture-'+who)),503,'BUSY');
  assert.deepEqual(stuck.stats(),{started:4,open:4,peak:4},kind);assert.equal(drafts,0);
  // One settled call makes room for exactly one more.
  stuck.one();await tick();
  await code(await handle(request(undefined,'fixture-e')),504,'TIMEOUT');await code(await handle(request(undefined,'fixture-f')),503,'BUSY');
  assert.deepEqual(stuck.stats(),{started:5,open:4,peak:4},kind);
  // Late answers start no draft, and service returns for everyone.
  stuck.recover();await tick();assert.equal(drafts,0,kind);
  for(const who of ['a','b','c','d','e'])assert.equal((await handle(request(undefined,'fixture-'+who))).status,200,kind);
  assert.equal(drafts,5);
 }
});
test('an open call that fails late also makes room again', async () => {
 let fail,calls=0;const handle=service({timeoutMs:5,concurrentLimit:1,authorize:()=>++calls===1?new Promise((_,r)=>{fail=r;}):true});
 await code(await handle(request()),504,'TIMEOUT');await code(await handle(request()),503,'BUSY');
 fail(Error('private'));await tick();assert.equal((await handle(request())).status,200);
});
test('the limit on open calls does not refuse requests that run at the same time', async () => {
 const slow=()=>new Promise(r=>setTimeout(()=>r(true),5));
 const handle=service({concurrentLimit:10,userLimit:100,globalLimit:100,authorize:slow,quota:{take:slow},lookups:{take:slow}});
 for(const r of await Promise.all(Array.from({length:10},()=>handle(request()))))assert.equal(r.status,200);
 for(const bad of [{openCallLimit:0},{openCallLimit:41},{openCallLimit:2,openCallsPerPrincipal:3}])assert.throws(()=>service(bad));
});
