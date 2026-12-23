import {reviewPacket} from './review-packet.mjs';
import {previewBrief,approveBrief,localDraft} from './core.mjs';
const $=id=>document.getElementById(id);
let preview=null,draft=null;
const elt=(tag,text)=>{const e=document.createElement(tag);e.textContent=text;return e;};
function hideMeasurement(){$('measurementPlan').hidden=true;$('measurementPlan').open=false;$('measurementFields').replaceChildren();}
function showMeasurement(m){
 const rows=[['Primary metric',m.primaryMetric],['Primary numerator',m.numerator],['Secondary metric',m.secondaryMetric],['Secondary numerator',m.secondaryNumerator],['Secondary metric use',m.secondaryUse],['Denominator',m.denominator],['Comparability',m.comparability],['Exposure',m.exposure],['Attribution window',m.window],['Guardrails',m.guardrails],['Instrumentation QA',m.qa],['Context check',m.contextCheck],['Decision plan',m.decision],['Multiple hypotheses',m.multiplicity]];
 $('measurementFields').replaceChildren(...rows.flatMap(([label,value])=>[elt('dt',label),elt('dd',value)]));
 $('measurementPlan').hidden=false;
}
function ideaCard(idea){
 const card=document.createElement('article');card.className='result';
 const heading=elt('h3',idea.priority.order+'. '+idea.title);heading.id='idea-'+idea.id;card.setAttribute('aria-labelledby',heading.id);
 const list=document.createElement('dl');list.className='facts';
 const rows=[['Variant',idea.variant],['Control',idea.control],['Metrics',idea.primaryMetric+' (primary), '+idea.secondaryMetric+' (diagnostic)'],['Estimated effort',idea.effort],
  ['Confirm first',idea.experiment.prerequisite],['Guardrail',idea.experiment.guardrail],['Next step',idea.experiment.nextStep],
  ['Based on','Template '+idea.attribution.templateId+' and the friction you selected. The rationale is an assumption. Not observed: '+idea.attribution.notObserved.join(', ')+'.']];
 list.append(...rows.flatMap(([label,value])=>[elt('dt',label),elt('dd',value)]));
 card.append(heading,elt('p',idea.hypothesis),list,elt('p',idea.evidence+' '+idea.limitations));
 return card;
}
function invalidate(){
 hideMeasurement();preview=null;draft=null;$('approved').checked=false;$('approved').disabled=true;$('generate').disabled=true;$('export').disabled=true;$('exportReview').disabled=true;
 $('previewOutput').textContent='Preview the selected brief first.';$('ideas').replaceChildren();$('status').textContent='';
}
$('brief').addEventListener('change',e=>{if(e.target.id!=='approved')invalidate();});
$('preview').addEventListener('click',()=>{invalidate();try{
 preview=previewBrief({context:$('context').value,goal:$('goal').value,friction:$('friction').value,evidence:$('evidence').value});
 $('previewOutput').textContent=JSON.stringify(preview,null,2);$('approved').disabled=false;$('status').textContent='Only these synthetic choices will be used; nothing is transmitted.';
 }catch{$('status').textContent='Choose a valid synthetic brief.';}});
$('approved').addEventListener('change',()=>{$('generate').disabled=!preview||!$('approved').checked;draft=null;hideMeasurement();$('ideas').replaceChildren();$('export').disabled=true;$('exportReview').disabled=true;});
$('brief').addEventListener('submit',e=>{e.preventDefault();try{
 draft=localDraft(approveBrief(preview,$('approved').checked));$('ideas').replaceChildren();showMeasurement(draft.measurement);
 for(const idea of draft.ideas)$('ideas').append(ideaCard(idea));
 $('status').textContent='Three template hypotheses generated locally, ordered by estimated effort; no AI call.';$('export').disabled=false;$('exportReview').disabled=false;
 }catch{draft=null;hideMeasurement();$('ideas').replaceChildren();$('export').disabled=true;$('exportReview').disabled=true;$('status').textContent='Preview and approve valid synthetic inputs before generating.';}});
$('export').addEventListener('click',()=>{if(!draft)return;const file=new Blob([JSON.stringify(draft,null,2)],{type:'application/json'});const url=URL.createObjectURL(file);const link=document.createElement('a');link.href=url;link.download='liftharrier-draft.json';link.click();setTimeout(()=>URL.revokeObjectURL(url),1000);$('status').textContent='JSON export prepared.';});
$('exportReview').addEventListener('click',()=>{if(!draft)return;const file=new Blob([reviewPacket(draft)],{type:'text/markdown;charset=utf-8'});const url=URL.createObjectURL(file);const link=document.createElement('a');link.href=url;link.download='liftharrier-review.md';link.click();setTimeout(()=>URL.revokeObjectURL(url),1000);$('status').textContent='Unreviewed practitioner packet prepared.';});
invalidate();
