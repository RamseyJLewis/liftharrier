import {reviewPacket} from './review-packet.mjs';
import {previewBrief,approveBrief,localDraft} from './core.mjs';
const $=id=>document.getElementById(id);
let preview=null,draft=null;
const elt=(tag,text)=>{const e=document.createElement(tag);e.textContent=text;return e;};
function hideMeasurement(){$('measurementPlan').hidden=true;$('measurementPlan').open=false;$('measurementFields').replaceChildren();}
function showMeasurement(m){
 const rows=[['Primary metric',m.primaryMetric],['Primary numerator',m.numerator],['Secondary metric',m.secondaryMetric],['Secondary numerator',m.secondaryNumerator],['Denominator',m.denominator],['Attribution window',m.window],['Guardrails',m.guardrails],['Instrumentation QA',m.qa],['Context check',m.contextCheck],['Decision plan',m.decision]];
 $('measurementFields').replaceChildren(...rows.flatMap(([label,value])=>[elt('dt',label),elt('dd',value)]));
 $('measurementPlan').hidden=false;
}
function invalidate(){
 hideMeasurement();preview=null;draft=null;$('approved').checked=false;$('approved').disabled=true;$('generate').disabled=true;$('export').disabled=true;$('exportReview').disabled=true;
 $('previewOutput').textContent='Preview the selected brief first.';$('ideas').replaceChildren();$('status').textContent='';
}
$('brief').addEventListener('change',e=>{if(e.target.id!=='approved')invalidate();});
$('preview').addEventListener('click',()=>{invalidate();try{
 preview=previewBrief({context:$('context').value,goal:$('goal').value,friction:$('friction').value});
 $('previewOutput').textContent=JSON.stringify(preview,null,2);$('approved').disabled=false;$('status').textContent='Only these synthetic choices will be used; nothing is transmitted.';
 }catch{$('status').textContent='Choose a valid synthetic brief.';}});
$('approved').addEventListener('change',()=>{$('generate').disabled=!preview||!$('approved').checked;draft=null;hideMeasurement();$('ideas').replaceChildren();$('export').disabled=true;$('exportReview').disabled=true;});
$('brief').addEventListener('submit',e=>{e.preventDefault();try{
 draft=localDraft(approveBrief(preview,$('approved').checked));$('ideas').replaceChildren();showMeasurement(draft.measurement);
 for(const idea of draft.ideas){const card=document.createElement('article');card.className='result';card.append(elt('h3',idea.title),elt('p',idea.hypothesis),elt('p','Control: '+idea.control),elt('p','Variant: '+idea.variant),elt('p','Primary: '+idea.primaryMetric+' · Secondary: '+idea.secondaryMetric+' · Effort: '+idea.effort),elt('p',idea.measurement),elt('p',idea.evidence+' '+idea.limitations));$('ideas').append(card);}
 $('status').textContent='Template hypotheses generated locally; no AI call.';$('export').disabled=false;$('exportReview').disabled=false;
 }catch{draft=null;hideMeasurement();$('ideas').replaceChildren();$('export').disabled=true;$('exportReview').disabled=true;$('status').textContent='Preview and approve valid synthetic inputs before generating.';}});
$('export').addEventListener('click',()=>{if(!draft)return;const file=new Blob([JSON.stringify(draft,null,2)],{type:'application/json'});const url=URL.createObjectURL(file);const link=document.createElement('a');link.href=url;link.download='ideateharrier-draft.json';link.click();setTimeout(()=>URL.revokeObjectURL(url),1000);$('status').textContent='JSON export prepared.';});
$('exportReview').addEventListener('click',()=>{if(!draft)return;const file=new Blob([reviewPacket(draft)],{type:'text/markdown;charset=utf-8'});const url=URL.createObjectURL(file);const link=document.createElement('a');link.href=url;link.download='ideateharrier-review.md';link.click();setTimeout(()=>URL.revokeObjectURL(url),1000);$('status').textContent='Unreviewed practitioner packet prepared.';});
invalidate();
