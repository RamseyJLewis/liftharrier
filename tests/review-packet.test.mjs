import test from 'node:test';
import assert from 'node:assert/strict';
import {approveBrief,previewBrief,localDraft} from '../demo/core.mjs';
import {reviewPacket,experimentBrief,RUBRIC,RUBRIC_VERSION} from '../demo/review-packet.mjs';
test('all 27 synthetic briefs create unreviewed practitioner packets with three full checklists',()=>{
 for(const context of ['ecommerce','saas','content'])for(const goal of ['conversion','engagement','lead'])for(const friction of ['clarity','trust','effort']){
  const d=localDraft(approveBrief(previewBrief({context,goal,friction,evidence:'none'}),true)),r=reviewPacket(d);
  assert.match(r,/Status: UNREVIEWED/);assert.ok(r.includes(RUBRIC_VERSION));assert.equal((r.match(/- \[ \]/g)||[]).length,3*RUBRIC.length);
  for(const idea of d.ideas){assert.ok(r.includes(idea.title));assert.ok(r.includes(idea.primaryMetric));}
  assert.ok(r.includes('Decision: pending'));assert.doesNotMatch(r,/- \[x\]/i);
 }
});
test('unapproved, unsupported modes or malformed drafts cannot become a review packet',()=>{
 const d=localDraft(approveBrief(previewBrief({context:'saas',goal:'lead',friction:'effort',evidence:'none'}),true));
 assert.throws(()=>reviewPacket({...d,mode:'server-mock'}));assert.throws(()=>reviewPacket({...d,ideas:[]}));
 assert.throws(()=>reviewPacket(null));assert.throws(()=>reviewPacket(previewBrief(d.brief)));
});

test('each of 81 candidates exports only its own idea with the complete unverified plan and rubric',()=>{
 for(const context of ['ecommerce','saas','content'])for(const goal of ['conversion','engagement','lead'])for(const friction of ['clarity','trust','effort']){
  const d=localDraft(approveBrief(previewBrief({context,goal,friction,evidence:'none'}),true));
  const packet=reviewPacket(d);
  for(const idea of d.ideas){
   const r=experimentBrief(d,idea.id);
   assert.match(r,/^# LiftHarrier — Experiment brief\n/);
   assert.match(r,/Status: UNREVIEWED/);
   assert.ok(r.includes('Selected idea '+idea.priority.order+' of '+d.ideas.length+';'));
   assert.equal((r.match(/- \[ \]/g)||[]).length,RUBRIC.length);
   assert.equal(r.split('## Proposed measurement contract (unverified)')[1].split('## How to review')[0],packet.split('## Proposed measurement contract (unverified)')[1].split('## How to review')[0]);
   for(const other of d.ideas){
    const heading='\n## '+other.title+'\n';
    assert.equal(r.includes(heading),idea.id===other.id);
   }
   const section=packet.split('\n## '+idea.title+'\n')[1].split(/\n## |Do not launch an experiment/)[0];
   assert.ok(r.includes(section));
   assert.match(r,/Decision: pending/);
   assert.match(r,/Do not launch an experiment/);
  }
  assert.equal(reviewPacket(d),packet);
 }
});
test('single-idea brief works after elements rule two candidates out',()=>{
 const d=localDraft(approveBrief(previewBrief({context:'content',goal:'lead',friction:'effort',evidence:'none',elements:{form:'absent'}}),true));
 assert.equal(d.ideas.length,1);
 assert.match(experimentBrief(d,d.ideas[0].id),/Selected idea 1 of 1;/);
});
test('selection cannot bypass validation of the rest of the draft or accept invalid ids',()=>{
 const d=localDraft(approveBrief(previewBrief({context:'ecommerce',goal:'conversion',friction:'clarity',evidence:'none'}),true));
 for(const id of [undefined,null,'1',0,4,NaN,{},true])assert.throws(()=>experimentBrief(d,id),/INVALID_IDEA/);
 const tampered=structuredClone(d);tampered.ideas[1].title='Altered proposal';
 assert.throws(()=>experimentBrief(tampered,1),/INVALID_REVIEW_DRAFT/);
 assert.throws(()=>experimentBrief({...d,measurement:{...d.measurement,status:'verified'}},1));
 assert.throws(()=>experimentBrief({...d,mode:'server-mock'},1));
 assert.throws(()=>experimentBrief({...d,ideas:[d.ideas[0]]},1));
});
