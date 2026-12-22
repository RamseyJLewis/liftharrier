import test from 'node:test';
import assert from 'node:assert/strict';
import { generateIdeas, validateIdeas, previewBrief, approveBrief, validateApprovedBrief, localDraft } from '../demo/core.mjs';
import { readFileSync } from 'node:fs';
const brief={context:'ecommerce',goal:'conversion',friction:'trust'};
const approval=()=>approveBrief(previewBrief(brief),true);
test('three valid stable reviewable drafts for all 27 supported briefs',()=>{
 for(const context of ['ecommerce','saas','content'])for(const goal of ['conversion','engagement','lead'])for(const friction of ['clarity','trust','effort']){
  const b={context,goal,friction}, a=generateIdeas(b);
  assert.equal(a.length,3);assert.deepEqual(a,generateIdeas(b));
  assert.deepEqual(validateIdeas(a,b),a);
  assert.ok(a.every(x=>x.hypothesis.includes('may improve')&&x.evidence.includes('Hypothesis only')));
 }
});
test('strict synthetic input rejects extra fields, inherited names, arbitrary text, accessors and missing fields',()=>{
 for(const x of [null,'unknown','constructor','__proto__'])assert.throws(()=>generateIdeas({...brief,context:x}));
 for(const b of [{...brief,url:'https://example.test'}, {...brief,friction:'private text'}, {context:brief.context}, Object.create(brief)])assert.throws(()=>previewBrief(b));
 let called=false;const accessor={...brief};Object.defineProperty(accessor,'context',{enumerable:true,get(){called=true;return 'ecommerce';}});assert.throws(()=>previewBrief(accessor));assert.equal(called,false);
});
test('preview does not authorize generation, explicit approval and exact schema required',()=>{
 const p=previewBrief(brief);assert.equal(p.source,'synthetic-fixture');assert.throws(()=>localDraft(p));assert.throws(()=>approveBrief(p,false));
 assert.throws(()=>validateApprovedBrief({...approval(),approved:'true'}));assert.throws(()=>validateApprovedBrief({...approval(),source:'captured-page'}));
 assert.throws(()=>validateApprovedBrief({...approval(),secret:'example'}));assert.equal(localDraft(approval()).mode,'offline-template');
});
test('mock output rejects untrusted or unsupported result shape',()=>{
 const bads=[{title:'<script>alert(1)</script>'},{title:'Guaranteed results'},{variant:'https://example.test'},{hypothesis:'This will win'},{primaryMetric:'Revenue'},{evidence:'Proved lift'},{limitations:''},{effort:'unknown'},{title:'x'.repeat(101)},{extra:true}];
 for(const bad of bads){const a=generateIdeas(brief);Object.assign(a[0],bad);assert.throws(()=>validateIdeas(a,brief));}
 const a=generateIdeas(brief);a[1].title=a[0].title.toUpperCase();assert.throws(()=>validateIdeas(a,brief));
 const b=generateIdeas(brief);b[1].variant=b[0].variant;assert.throws(()=>validateIdeas(b,brief));
 assert.throws(()=>validateIdeas(generateIdeas(brief).slice(0,2),brief));
 const c=generateIdeas(brief);let called=false;Object.defineProperty(c[0],'title',{enumerable:true,get(){called=true;return 'Unsafe';}});assert.throws(()=>validateIdeas(c,brief));assert.equal(called,false);
});
test('preview UI preserves explicit approval and no-network CSP; result rendering uses textContent',()=>{
 const html=readFileSync(new URL('../demo/index.html',import.meta.url),'utf8');
 for(const id of ['preview','previewOutput','approved','generate','export'])assert.ok(html.includes('id="'+id+'"'));
 assert.match(html,/connect-src 'none'/);assert.match(html,/id="approved" type="checkbox" disabled/);assert.match(html,/id="generate"[^>]+disabled/);
 const js=readFileSync(new URL('../demo/app.mjs',import.meta.url),'utf8');assert.match(js,/textContent/);assert.doesNotMatch(js,/innerHTML|fetch\(/);
});
