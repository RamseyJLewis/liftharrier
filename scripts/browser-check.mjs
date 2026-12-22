import assert from 'node:assert/strict';
import {runBrowserChecks} from './browser-harness.mjs';
await runBrowserChecks(async b=>{
 assert.equal(await b.evaluate('return getComputedStyle(document.body).backgroundColor'),'rgb(16, 24, 32)');
 assert.equal(await b.evaluate('return getComputedStyle(document.querySelector(".primary")).backgroundColor'),'rgb(223, 191, 136)');
 assert.equal(await b.evaluate('return getComputedStyle(document.querySelector(".primary")).color'),'rgb(16, 24, 32)');
 assert.equal(await b.disabled('#approved'),true);assert.equal(await b.disabled('#generate'),true);assert.equal(await b.disabled('#export'),true);assert.equal(await b.hidden('#measurementPlan'),true);
 await b.focus('#preview');await b.keyboard('\uE007');assert.equal(await b.disabled('#approved'),false);assert.equal(await b.disabled('#generate'),true);
 const preview=JSON.parse(await b.read('#previewOutput'));assert.equal(preview.schema,'harrier-ideate-brief/1');assert.equal(preview.source,'synthetic-fixture');assert.equal(Object.keys(preview.brief).length,3);
 await b.focus('#approved');await b.keyboard(' ');assert.equal(await b.disabled('#generate'),false);
 await b.click('#generate');assert.equal(await b.count('#ideas article'),3);assert.match(await b.read('#status'),/no AI call/);
 const draft=JSON.parse(await b.download('#export','ideateharrier-draft.json'));assert.equal(draft.schema,'harrier-ideate-draft/3');assert.equal(draft.mode,'offline-template');assert.equal(draft.ideas.length,3);assert.equal(draft.measurement.status,'proposed-unverified');assert.match(draft.measurement.denominator,/randomized participants/);assert.equal(await b.hidden('#measurementPlan'),false);
 const packet=await b.download('#exportReview','ideateharrier-review.md');assert.match(packet,/UNREVIEWED/);assert.match(packet,/Proposed measurement contract/);assert.equal((packet.match(/- \[ \]/g)||[]).length,18);
 await b.set('#goal','lead');assert.equal(await b.disabled('#approved'),true);assert.equal(await b.disabled('#generate'),true);assert.equal(await b.disabled('#export'),true);assert.equal(await b.disabled('#exportReview'),true);assert.equal(await b.count('#ideas article'),0);assert.equal(await b.hidden('#measurementPlan'),true);
 await b.click('#preview');await b.click('#approved');await b.click('#generate');assert.match(await b.read('#ideas'),/Lead completion rate/);assert.match(await b.read('#measurementFields'),/successful lead submission/);await b.click('#measurementPlan summary');assert.equal(await b.evaluate('return document.querySelector("#measurementPlan").open'),true);
 await b.screenshot('ideate-desktop');await b.evaluate('document.querySelector("#measurementPlan").scrollIntoView({block:"center"})');await b.screenshot('ideate-detail');await b.viewport(390,844,true);await b.layout(390);await b.screenshot('ideate-mobile');
 await b.click('#approved');assert.equal(await b.disabled('#generate'),true);assert.equal(await b.disabled('#export'),true);
 console.log('Ideate: explicit approval, keyboard controls, three templates, JSON download, edit/revoke invalidation, mobile layout.');
});
