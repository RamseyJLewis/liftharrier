import assert from 'node:assert/strict';
import {runBrowserChecks} from './browser-harness.mjs';
await runBrowserChecks(async b=>{
 assert.equal(await b.disabled('#approved'),true);assert.equal(await b.disabled('#generate'),true);assert.equal(await b.disabled('#export'),true);
 await b.focus('#preview');await b.keyboard('\uE007');assert.equal(await b.disabled('#approved'),false);assert.equal(await b.disabled('#generate'),true);
 const preview=JSON.parse(await b.read('#previewOutput'));assert.equal(preview.schema,'harrier-ideate-brief/1');assert.equal(preview.source,'synthetic-fixture');assert.equal(Object.keys(preview.brief).length,3);
 await b.focus('#approved');await b.keyboard(' ');assert.equal(await b.disabled('#generate'),false);
 await b.click('#generate');assert.equal(await b.count('#ideas article'),3);assert.match(await b.read('#status'),/no AI call/);
 const draft=JSON.parse(await b.download('#export','ideateharrier-draft.json'));assert.equal(draft.schema,'harrier-ideate-draft/2');assert.equal(draft.mode,'offline-template');assert.equal(draft.ideas.length,3);
 const packet=await b.download('#exportReview','ideateharrier-review.md');assert.match(packet,/UNREVIEWED/);assert.equal((packet.match(/- \[ \]/g)||[]).length,18);
 await b.set('#goal','lead');assert.equal(await b.disabled('#approved'),true);assert.equal(await b.disabled('#generate'),true);assert.equal(await b.disabled('#export'),true);assert.equal(await b.disabled('#exportReview'),true);assert.equal(await b.count('#ideas article'),0);
 await b.click('#preview');await b.click('#approved');await b.click('#generate');assert.match(await b.read('#ideas'),/Lead completion rate/);
 await b.screenshot('ideate-desktop');await b.viewport(390,844,true);await b.layout(390);await b.screenshot('ideate-mobile');
 await b.click('#approved');assert.equal(await b.disabled('#generate'),true);assert.equal(await b.disabled('#export'),true);
 console.log('Ideate: explicit approval, keyboard controls, three templates, JSON download, edit/revoke invalidation, mobile layout.');
});
