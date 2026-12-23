import test from 'node:test';
import assert from 'node:assert/strict';
import {approveBrief,previewBrief,localDraft,measurementContract,validateLocalDraft} from '../demo/core.mjs';
import {reviewPacket} from '../demo/review-packet.mjs';
const approved=brief=>approveBrief(previewBrief(brief),true);
test('all 27 local briefs include deterministic unverified participant-level measurement contracts',()=>{
 for(const context of ['ecommerce','saas','content'])for(const goal of ['conversion','engagement','lead'])for(const friction of ['clarity','trust','effort']){
  const brief={context,goal,friction,evidence:'none'},d=localDraft(approved(brief));
  assert.equal(d.schema,'harrier-ideate-draft/6');assert.deepEqual(d.measurement,measurementContract(brief));assert.deepEqual(validateLocalDraft(JSON.parse(JSON.stringify(d))),d);
  assert.equal(d.measurement.status,'proposed-unverified');assert.match(d.measurement.numerator,/Unique eligible randomized participants/);
  assert.match(d.measurement.denominator,/All eligible randomized participants/);assert.match(d.measurement.window,/Not selected/);
  assert.ok(d.ideas.every(i=>i.primaryMetric===d.measurement.primaryMetric&&i.secondaryMetric===d.measurement.secondaryMetric));
  assert.match(reviewPacket(d),/Proposed measurement contract/);
  if(goal==='lead')assert.match(d.measurement.numerator,/successful lead submission/);
 }
});
test('review prevents altered contracts and non-local drafts from being treated as validated',()=>{
 const d=localDraft(approved({context:'saas',goal:'lead',friction:'trust',evidence:'none'}));
 assert.throws(()=>reviewPacket({...d,measurement:{...d.measurement,status:'verified'}}));
 assert.throws(()=>reviewPacket({...d,measurement:{...d.measurement,numerator:'All page views'}}));
 assert.throws(()=>reviewPacket({...d,measurement:{...d.measurement,secret:'not allowed'}}));
 let invoked=false;const altered={...d.measurement};Object.defineProperty(altered,'numerator',{enumerable:true,get(){invoked=true;return 'unsupported';}});
 assert.throws(()=>reviewPacket({...d,measurement:altered}));assert.equal(invoked,false);
});
