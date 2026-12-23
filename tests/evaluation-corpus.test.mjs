import test from 'node:test';
import assert from 'node:assert/strict';
import {buildEvaluationCorpus,RUBRIC} from '../scripts/build-evaluation-corpus.mjs';
test('81 deterministic review rows cover all 27 contexts, three ideas each',()=>{
 const corpus=buildEvaluationCorpus();assert.deepEqual(corpus,buildEvaluationCorpus());
 assert.equal(corpus.entries.length,81);assert.equal(new Set(corpus.entries.map(r=>r.id)).size,81);
 assert.equal(new Set(corpus.entries.map(r=>JSON.stringify(r.brief))).size,27);
 const groups=new Map();
 for(const row of corpus.entries){
  const key=JSON.stringify(row.brief);groups.set(key,(groups.get(key)??0)+1);
  assert.equal(row.measurement.status,'proposed-unverified');
  assert.equal(row.idea.primaryMetric,row.measurement.primaryMetric);
  assert.equal(row.idea.secondaryMetric,row.measurement.secondaryMetric);
  assert.match(row.applicability,/not observed/);assert.equal(row.review.status,'pending');
  assert.deepEqual(Object.keys(row.review.scores),RUBRIC.map(x=>x.key));
  assert.ok(Object.values(row.review.scores).every(x=>x===null));
  assert.equal(row.review.notes,'');
 }
 assert.ok([...groups.values()].every(count=>count===3));
 assert.match(corpus.interpretation,/No observed conversion evidence/);
});
