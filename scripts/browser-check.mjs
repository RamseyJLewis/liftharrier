import assert from 'node:assert/strict';
import {runBrowserChecks} from './browser-harness.mjs';
await runBrowserChecks(async b=>{
 assert.ok(await b.evaluate('return document.fonts.ready.then(()=>["400","500","600"].every(w=>document.fonts.check(w+" 16px Barlow")&&[...document.fonts].some(f=>f.family.includes("Barlow")&&f.weight===w&&f.status==="loaded")))'));
 assert.ok(await b.evaluate('return document.querySelector("link[rel=icon]")?.getAttribute("href")?.endsWith(".png") === true'));
 assert.equal(await b.evaluate('return getComputedStyle(document.body).backgroundColor'),'rgb(16, 24, 32)');
 assert.equal(await b.disabled('#approved'),true);assert.equal(await b.disabled('#generate'),true);assert.equal(await b.disabled('#export'),true);assert.equal(await b.hidden('#measurementPlan'),true);
 await b.accessible('start, desktop');
 await b.focus('#preview');await b.keyboard('\uE007');assert.equal(await b.disabled('#approved'),false);assert.equal(await b.disabled('#generate'),true);
 const preview=JSON.parse(await b.read('#previewOutput'));assert.equal(preview.schema,'harrier-ideate-brief/5');assert.equal(preview.source,'synthetic-fixture');assert.equal(Object.keys(preview.brief).length,6);assert.deepEqual(preview.brief.elements,{cta:'unknown',options:'unknown'});
 await b.focus('#approved');await b.keyboard(' ');assert.equal(await b.disabled('#generate'),false);
 assert.deepEqual(await b.evaluate('const s=getComputedStyle(document.querySelector("#generate"));return [s.backgroundColor,s.color]'),['rgb(237, 241, 242)','rgb(16, 24, 32)']);
 await b.click('#generate');assert.equal(await b.count('#ideas article'),3);assert.match(await b.read('#status'),/no AI call/);assert.equal(await b.evaluate('return document.activeElement.id'),'resultsTitle');
 const draft=JSON.parse(await b.download('#export','liftharrier-draft.json'));assert.equal(draft.schema,'harrier-ideate-draft/8');assert.equal(draft.mode,'offline-template');assert.equal(draft.ideas.length,3);assert.equal(draft.measurement.status,'proposed-unverified');assert.match(draft.measurement.denominator,/randomized participants/);assert.equal(await b.hidden('#measurementPlan'),false);
 const packet=await b.download('#exportReview','liftharrier-review.md');assert.match(packet,/UNREVIEWED/);assert.doesNotMatch(packet,/\bundefined\b/i);assert.match(packet,/Proposed measurement contract/);assert.equal((packet.match(/- \[ \]/g)||[]).length,18);
 assert.equal(draft.ideas[0].attribution.evidence.level,'none');assert.match(await b.read('#ideas'),/Collect authorized evidence/);assert.equal((await b.read('#ideas')).match(/\(expected to (?:rise|fall)\)/g).length,3);
 await b.set('#evidence','analytics');assert.equal(await b.disabled('#approved'),true);assert.equal(await b.count('#ideas article'),0);
 await b.set('#goal','lead');assert.equal(await b.disabled('#approved'),true);assert.equal(await b.disabled('#generate'),true);assert.equal(await b.disabled('#export'),true);assert.equal(await b.disabled('#exportReview'),true);assert.equal(await b.count('#ideas article'),0);assert.equal(await b.hidden('#measurementPlan'),true);
 await b.click('#preview');await b.click('#approved');await b.click('#generate');assert.match(await b.read('#ideas'),/Lead completion rate/);assert.match(await b.read('#ideas'),/analytics show where/);assert.match(await b.read('#measurementFields'),/successful lead submission/);await b.click('#measurementPlan summary');assert.equal(await b.evaluate('return document.querySelector("#measurementPlan").open'),true);
 assert.deepEqual(await b.evaluate('return [...new Set([...document.querySelectorAll("#ideas .hx-scale text")].map(t=>getComputedStyle(t).fill))].sort()'),['rgb(16, 24, 32)','rgb(68, 86, 95)']);assert.equal(await b.evaluate('return getComputedStyle(document.querySelector("#ideas article")).backgroundColor'),'rgb(251, 252, 252)');
 await b.accessible('results, desktop');await b.screenshot('ideate-desktop');await b.evaluate('document.querySelector("#measurementPlan").scrollIntoView({block:"center"})');await b.screenshot('ideate-detail');await b.evaluate('document.querySelector("#ideas").scrollIntoView({block:"start"})');await b.screenshot('ideate-cards');await b.viewport(390,844,true);await b.layout(390);await b.accessible('results, mobile');await b.viewport(320,844,true);await b.layout(320);await b.accessible('results, 320 px');await b.viewport(390,844,true);await b.screenshot('ideate-mobile');await b.evaluate('document.querySelector("#ideas").scrollIntoView({block:"start"})');await b.screenshot('ideate-cards-mobile');
 await b.click('#approved');assert.equal(await b.disabled('#generate'),true);assert.equal(await b.disabled('#export'),true);
 // Page elements change with the brief, rule ideas out, and can rule out every idea.
 await b.viewport(1280,900);await b.set('#context','content');await b.set('#goal','lead');await b.set('#friction','effort');
 assert.equal(await b.count('#elementFields select'),1);await b.set('#element-form','absent');
 await b.click('#preview');await b.click('#approved');await b.click('#generate');assert.equal(await b.count('#ideas article'),1);assert.match(await b.read('#status'),/1 template hypothesis .*2 templates were left out/);await b.accessible('one idea');await b.screenshot('ideate-elements');
 await b.set('#goal','engagement');await b.set('#friction','trust');assert.equal(await b.count('#elementFields select'),2);
 for(const id of ['authorship','commercial'])await b.set('#element-'+id,'absent');
 await b.click('#preview');await b.click('#approved');await b.click('#generate');assert.equal(await b.count('#ideas article'),0);assert.match(await b.read('#status'),/No template fits/);assert.equal(await b.disabled('#export'),true);
 // Browser history may restore native select values without firing change.
 await b.evaluate('document.querySelector("#context").value="saas";document.querySelector("#goal").value="lead";window.dispatchEvent(new PageTransitionEvent("pageshow"));');
 assert.equal(await b.count('#elementFields select'),4);assert.equal(await b.disabled('#generate'),true);
 await b.click('#preview');const restored=JSON.parse(await b.read('#previewOutput'));assert.equal(restored.brief.context,'saas');assert.equal(restored.brief.goal,'lead');assert.equal(await b.disabled('#approved'),false);
 // Optional context: choices follow the brief, change the ideas, add an invented example, and clear on edit.
 await b.set('#goal','lead');await b.set('#friction','clarity');assert.equal(await b.count('#detailFields select'),5);
 for(const [key,value] of [['offer','sales-led'],['symptom','no-action'],['device','phone'],['arrival','ad'],['scope','layout']])await b.set('#detail-'+key,value);
 await b.click('#preview');assert.equal(JSON.parse(await b.read('#previewOutput')).brief.details.offer,'sales-led');await b.click('#approved');await b.click('#generate');
 assert.equal(await b.count('#ideas .example'),3);assert.match(await b.read('#ideas'),/Invented example: payroll software/);assert.match(await b.read('#ideas'),/Fits your answers/);assert.match(await b.read('#contextNotes'),/Check that the problem exists first/);assert.match(await b.read('#status'),/ordered by fit with your answers/);
 await b.accessible('context, desktop');await b.evaluate('document.querySelector("#contextNotes").scrollIntoView({block:"start"})');await b.screenshot('ideate-context');await b.evaluate('document.querySelector("#details").scrollIntoView({block:"start"})');await b.screenshot('ideate-context-form');
 await b.viewport(390,844,true);await b.layout(390);await b.accessible('context, mobile');
 // On a phone, the first result and the status are on screen right after Generate.
 await b.evaluate('scrollTo(0,0)');await b.click('#generate');assert.ok(await b.evaluate('const on=e=>{const r=e.getBoundingClientRect();return r.top>=0&&r.top<innerHeight;};return on(document.querySelector("#resultsTitle"))&&on(document.querySelector("#status"));'),'results are off screen on a phone');
 await b.evaluate('document.querySelector("#ideas").scrollIntoView({block:"start"})');await b.screenshot('ideate-context-mobile');await b.viewport(320,844,true);await b.layout(320);await b.viewport(1280,900);
 // A stated problem that no usable template acts on.
 await b.set('#friction','trust');await b.set('#detail-symptom','worried-data');await b.set('#element-form','absent');await b.click('#preview');await b.click('#approved');await b.click('#generate');
 assert.match(await b.read('#fit'),/No template that you can use acts on/);assert.ok(await b.evaluate('return Boolean(document.querySelector("#fit").compareDocumentPosition(document.querySelector("#ideas"))&Node.DOCUMENT_POSITION_FOLLOWING)'));assert.match(await b.read('#ideas'),/Alternative starting point/);await b.accessible('no matching idea');await b.set('#element-form','unknown');await b.set('#friction','clarity');await b.set('#detail-symptom','no-action');
 await b.set('#context','content');assert.equal(await b.evaluate('return document.querySelector("#detail-offer").value'),'unknown');assert.equal(await b.evaluate('return document.querySelector("#detail-symptom").value'),'no-action');assert.equal(await b.count('#ideas article'),0);assert.equal(await b.hidden('#contextNotes'),true);
 console.log('Ideate: explicit approval, keyboard controls, three templates, JSON download, edit/revoke invalidation, mobile layout.');
});
