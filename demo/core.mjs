// Synthetic, consent-previewed inputs only. No arbitrary page text or identifiers.
const labels=Object.freeze({ecommerce:'product page',saas:'SaaS landing page',content:'content page'});
const metricMap=Object.freeze({
 conversion:Object.freeze(['Conversion rate','Primary CTA click rate']),
 engagement:Object.freeze(['Engagement rate','Primary CTA click rate']),
 lead:Object.freeze(['Lead completion rate','Form start rate'])
});
const approaches=Object.freeze({
 clarity:[['Clarify the primary CTA','Replace generic CTA copy with a specific next step','clearer expectations may reduce uncertainty','low'],['Clarify the value proposition','Move a concise primary benefit above the CTA','better comprehension may strengthen intent','medium'],['Reduce competing actions','Make the primary action visually distinct from secondary links','clearer hierarchy may reduce decision friction','medium']],
 trust:[['Place reassurance near the CTA','Test a concise, accurate reassurance statement near the action','relevant reassurance may reduce uncertainty','low'],['Surface transparent next steps','Explain what happens immediately after the action','predictability may reduce hesitation','low'],['Highlight verified proof','Test existing verified proof or policies near the action','credible evidence may strengthen confidence','medium']],
 effort:[['Simplify the first step','Test removing a nonessential interaction','lower effort may reduce abandonment','medium'],['Improve form guidance','Add clear instructions and inline validation','clearer guidance may prevent avoidable errors','medium'],['Expose key information earlier','Move essential decision information before the action','earlier access may reduce unnecessary navigation','low']]
});
const evidence='Hypothesis only; validate with an authorized experiment.';
const limits='Synthetic brief; no observed conversion or customer data. Confirm the element exists and pre-specify measurement, sample size and decision rule.';
const briefKeys=['context','goal','friction'];
export const MAX_REQUEST_BYTES=2048;
export const MAX_RESPONSE_BYTES=12_288;
function strictRecord(value,keys){
 if(!value||typeof value!=='object'||Array.isArray(value)||![Object.prototype,null].includes(Object.getPrototypeOf(value)))throw Error('INVALID_SCHEMA');
 const d=Object.getOwnPropertyDescriptors(value),actual=Reflect.ownKeys(d);
 if(actual.length!==keys.length||actual.some(k=>typeof k!=='string'||!keys.includes(k)||!Object.hasOwn(d[k],'value')||!d[k].enumerable))throw Error('INVALID_SCHEMA');
 return Object.fromEntries(actual.map(k=>[k,d[k].value]));
}
export function validateBrief(value){
 const b=strictRecord(value,briefKeys);
 if(typeof b.context!=='string'||typeof b.goal!=='string'||typeof b.friction!=='string'||!Object.hasOwn(labels,b.context)||!Object.hasOwn(metricMap,b.goal)||!Object.hasOwn(approaches,b.friction))throw Error('INVALID_BRIEF');
 return {context:b.context,goal:b.goal,friction:b.friction};
}
export function previewBrief(input){return {schema:'harrier-ideate-brief/1',source:'synthetic-fixture',brief:validateBrief(input)};}
export function approveBrief(preview,approved){
 const b=strictRecord(preview,['schema','source','brief']);
 if(approved!==true||b.schema!=='harrier-ideate-brief/1'||b.source!=='synthetic-fixture')throw Error('APPROVAL_REQUIRED');
 return {...previewBrief(b.brief),approved:true};
}
export function validateApprovedBrief(input){
 const b=strictRecord(input,['schema','source','brief','approved']);
 return approveBrief({schema:b.schema,source:b.source,brief:b.brief},b.approved);
}
export function generateIdeas(value){
 const {context,goal,friction}=validateBrief(value);
 const [primaryMetric,secondaryMetric]=metricMap[goal];
 return approaches[friction].map(([title,variant,rationale,effort],i)=>({
  id:i+1,title,hypothesis:'If we '+variant.charAt(0).toLowerCase()+variant.slice(1)+' on the '+labels[context]+', then '+primaryMetric.toLowerCase()+' may improve because '+rationale+'.',
  control:'Existing experience (confirm in QA)',variant,primaryMetric,secondaryMetric,effort,rationale,
  measurement:'Measure the pre-specified primary metric per randomized eligible participant; define denominator and guardrails before launch.',
  evidence,limitations:limits
 }));
}
const ideaKeys=['id','title','hypothesis','control','variant','primaryMetric','secondaryMetric','effort','rationale','measurement','evidence','limitations'];
function safeText(value,max){
 // Output remains untrusted text and must be rendered with textContent; this is a bounded shape/evidence check, not semantic proof.
 return typeof value==='string'&&value.trim()===value&&value.length>0&&value.length<=max&&!/[\u0000-\u001f\u007f<>]/u.test(value)&&!/https?:|\bguaranteed\b|\bwill win\b|\bproved lift\b|\b\d+(?:\.\d+)?\s*%\s*(?:lift|increase|uplift)\b/i.test(value);
}
export function validateIdeas(raw,brief){
 const b=validateBrief(brief),[primary,secondary]=metricMap[b.goal];
 if(!Array.isArray(raw)||Object.getPrototypeOf(raw)!==Array.prototype||raw.length!==3)throw Error('INVALID_PROVIDER_OUTPUT');
 const descriptors=Object.getOwnPropertyDescriptors(raw);
 if(Reflect.ownKeys(descriptors).length!==4)throw Error('INVALID_PROVIDER_OUTPUT');
 const seen=new Set();
 const clean=Array.from({length:3},(_,i)=>{
  const d=descriptors[i];if(!d||!Object.hasOwn(d,'value'))throw Error('INVALID_PROVIDER_OUTPUT');
  const o=strictRecord(d.value,ideaKeys);
  if(o.id!==i+1||o.primaryMetric!==primary||o.secondaryMetric!==secondary||!['low','medium','high'].includes(o.effort)||o.evidence!==evidence||o.limitations!==limits)throw Error('INVALID_PROVIDER_OUTPUT');
  for(const k of ['title','hypothesis','control','variant','rationale','measurement'])if(!safeText(o[k],k==='title'?100:450))throw Error('INVALID_PROVIDER_OUTPUT');
  if(!o.hypothesis.startsWith('If we ')||!o.hypothesis.includes(' may improve because '))throw Error('INVALID_PROVIDER_OUTPUT');
  for(const k of ['title','variant']){const key=k+':'+o[k].toLocaleLowerCase('en-US');if(seen.has(key))throw Error('INVALID_PROVIDER_OUTPUT');seen.add(key);}
  return Object.fromEntries(ideaKeys.map(k=>[k,o[k]]));
 });
 if(new TextEncoder().encode(JSON.stringify(clean)).byteLength>MAX_RESPONSE_BYTES)throw Error('INVALID_PROVIDER_OUTPUT');
 return clean;
}
// Proposed measurement contract, never a claim of verified event coverage.
// Numerators use unique randomized participants and a pre-specified window.
export function measurementContract(value){
 const {context,goal}=validateBrief(value);
 const [primaryMetric,secondaryMetric]=metricMap[goal];
 const numerator={
  conversion:'Unique eligible randomized participants completing the pre-defined conversion event within the pre-specified window.',
  engagement:'Unique eligible randomized participants completing the pre-defined qualifying engagement event within the pre-specified window.',
  lead:'Unique eligible randomized participants completing the pre-defined successful lead submission within the pre-specified window.'
 }[goal];
 const secondaryNumerator=goal==='lead'?'Unique eligible randomized participants starting the designated form within the same defined window.':'Unique eligible randomized participants clicking the designated primary CTA within the same defined window.';
 const contextCheck={
  ecommerce:'Verify the selected action exists on the product page and that the success event is deduplicated across checkout/navigation.',
  saas:'Verify the landing-page action and downstream success event; confirm eligibility and cross-page assignment continuity.',
  content:'Verify the content-page action and that the qualifying event represents meaningful behavior rather than an automatic page load.'
 }[context];
 return {schema:'harrier-ideate-measurement/1',status:'proposed-unverified',primaryMetric,numerator,secondaryMetric,secondaryNumerator,
  denominator:'All eligible randomized participants by assigned arm (intention-to-treat); define eligibility and assignment before launch.',
  window:'Not selected. Pre-specify the follow-up/attribution window and consistent observation cutoff before launch.',
  guardrails:'Select context-appropriate performance, error, abandonment and accessibility guardrails; set thresholds before launch.',
  qa:'Verify assignment, stable identifiers in an authorized environment, event deduplication, missing events, consent and sample ratio; no actual event names are verified.',
  contextCheck,decision:'Pre-specify baseline, minimum detectable effect, alpha, power, allocation and fixed horizon; review before launching.'};
}
export function localDraft(input){
 const envelope=validateApprovedBrief(input);
 return {schema:'harrier-ideate-draft/3',mode:'offline-template',brief:envelope.brief,measurement:measurementContract(envelope.brief),ideas:validateIdeas(generateIdeas(envelope.brief),envelope.brief)};
}
export function validateLocalDraft(value){
 const d=strictRecord(value,['schema','mode','brief','measurement','ideas']);
 if(d.schema!=='harrier-ideate-draft/3'||d.mode!=='offline-template')throw Error('INVALID_REVIEW_DRAFT');
 const brief=validateBrief(d.brief),measurement=measurementContract(brief),provided=strictRecord(d.measurement,Object.keys(measurement));
 for(const key of Object.keys(measurement))if(provided[key]!==measurement[key])throw Error('INVALID_MEASUREMENT_CONTRACT');
 return {schema:d.schema,mode:d.mode,brief,measurement,ideas:validateIdeas(d.ideas,brief)};
}
