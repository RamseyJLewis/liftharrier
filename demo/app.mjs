import {reviewPacket} from './review-packet.mjs';
import {previewBrief,approveBrief,localDraft,elementsFor,describeElement,detailsFor,describeDetail,describeWork,noMatchText,describeReasonCheck,countRuledOut} from './core.mjs';
const $=id=>document.getElementById(id);
let preview=null,draft=null;
const elt=(tag,text)=>{const e=document.createElement(tag);e.textContent=text;return e;};
function hideMeasurement(){$('measurementPlan').hidden=true;$('measurementPlan').open=false;$('measurementFields').replaceChildren();}
function showMeasurement(m){
 const rows=[['Primary metric',m.primaryMetric],['Primary numerator',m.numerator],['Secondary metric',m.secondaryMetric],['Secondary numerator',m.secondaryNumerator],['Secondary metric use',m.secondaryUse],['Denominator',m.denominator],['Comparability',m.comparability],['Exposure',m.exposure],['Attribution window',m.window],['Guardrails',m.guardrails],['Instrumentation QA',m.qa],['Context check',m.contextCheck],['Decision plan',m.decision],['Checking the reason',m.reasonCheck],['Multiple hypotheses',m.multiplicity]];
 $('measurementFields').replaceChildren(...rows.flatMap(([label,value])=>[elt('dt',label),elt('dd',value)]));
 $('measurementPlan').hidden=false;
}
function hideContext(){$('contextNotes').hidden=true;$('contextFields').replaceChildren();}
function showContext(c){
 const parts=c.problemFit?.status==='no-match'?[elt('p',noMatchText(c.problemFit))]:[];
 const list=(title,items)=>{if(!items.length)return;const ul=document.createElement('ul');ul.append(...items.map(x=>elt('li',x)));parts.push(elt('h4',title),ul);};
 list('Check that the problem exists first',c.confirmProblem);
 list('Plan the experiment around your audience',c.planNotes);
 list('Also watch',c.alsoWatch?[c.alsoWatch]:[]);
 if(c.unanswered.length)parts.push(elt('p','For more specific ideas, also answer: '+c.unanswered.map(x=>x.toLowerCase()).join(', ')+'.'));
 $('contextFields').replaceChildren(...parts);$('contextNotes').hidden=parts.length===0;
}
function exampleBlock(example){
 const box=document.createElement('div'),list=document.createElement('dl');box.className='example';list.className='facts';
 list.append(elt('dt','Now'),elt('dd',example.control),elt('dt','New version'),elt('dd',example.variant));
 box.append(elt('p','Invented example: '+example.about+'. Replace it with your own wording.'),list,...(example.ownerCheck?[elt('p',example.ownerCheck)]:[]));return box;
}
function ideaCard(idea){
 const card=document.createElement('article');card.className='result';
 const heading=elt('h3',idea.priority.order+'. '+idea.title);heading.id='idea-'+idea.id;card.setAttribute('aria-labelledby',heading.id);
 const list=document.createElement('dl');list.className='facts';
 const rows=[['Variant',idea.variant],['Control',idea.control],['Metrics',idea.primaryMetric+' (primary), '+idea.secondaryMetric+' (diagnostic)'],['Estimated effort',idea.effort+' ('+describeWork(idea.tailoring.work).toLowerCase()+')'],...(idea.tailoring.matchedAnswers.length?[['Fits your answers',idea.tailoring.matchedAnswers.join('; ')]]:[]),...(idea.tailoring.role==='alternative-starting-point'?[['Role','Alternative starting point. It does not act on the problem you described.']]:[]),
  ['Confirm first',idea.experiment.prerequisite],...(idea.attribution.elements.length?[['On the page',idea.attribution.elements.map(e=>e.name+' ('+(e.status==='stated-by-author'?'you said it is there':'not confirmed')+')').join(', ')]]:[]),['Check the reason',describeReasonCheck(idea.experiment.reasonCheck)+'. Proposed and not verified.'],['Guardrail',idea.experiment.guardrail],['Next step',idea.experiment.nextStep],
  ['Based on','Template '+idea.attribution.templateId+' and the friction you selected. The rationale is an assumption. Not observed: '+idea.attribution.notObserved.join(', ')+'.']];
 list.append(...rows.flatMap(([label,value])=>[elt('dt',label),elt('dd',value)]));
 card.append(heading,elt('p',idea.hypothesis),...(idea.tailoring.example?[exampleBlock(idea.tailoring.example)]:[]),list,elt('p',idea.evidence+' '+idea.limitations));
 return card;
}
function invalidate(){
 hideMeasurement();hideContext();preview=null;draft=null;$('approved').checked=false;$('approved').disabled=true;$('generate').disabled=true;$('export').disabled=true;$('exportReview').disabled=true;
 $('previewOutput').textContent='Preview the selected brief first.';$('ideas').replaceChildren();$('status').textContent='';$('exportStatus').textContent='';
}
const chosen=()=>({context:$('context').value,goal:$('goal').value,friction:$('friction').value,evidence:$('evidence').value});
const elementId=key=>'element-'+key;
// Ask only about elements that matter for this brief, and keep answers that still apply.
function showElements(){
 const kept=Object.fromEntries([...$('elementFields').querySelectorAll('select')].map(s=>[s.id,s.value]));
 $('elementFields').replaceChildren(...elementsFor(chosen()).map(key=>{
  const row=document.createElement('div'),label=elt('label',describeElement(key)),select=document.createElement('select');
  select.id=label.htmlFor=elementId(key);
  for(const [value,text] of [['unknown','Not sure'],['present','Yes, it is there'],['absent','No, it is missing']]){const option=elt('option',text);option.value=value;select.append(option);}
  select.value=kept[select.id]??'unknown';row.append(label,select);return row;
 }));
}
const detailId=key=>'detail-'+key;
const choicesNow=()=>detailsFor(chosen());
// Same idea for the optional context. An answer that no longer applies goes back to "Not sure".
function showDetails(){
 const kept=Object.fromEntries([...$('detailFields').querySelectorAll('select')].map(s=>[s.id,s.value]));
 $('detailFields').replaceChildren(...Object.entries(choicesNow()).map(([key,choices])=>{
  const row=document.createElement('div'),label=elt('label',describeDetail(key)),select=document.createElement('select');
  select.id=label.htmlFor=detailId(key);
  for(const c of [{value:'unknown',label:'Not sure'},...choices]){const option=elt('option',c.label);option.value=c.value;select.append(option);}
  const old=kept[select.id];select.value=choices.some(c=>c.value===old)?old:'unknown';row.append(label,select);return row;
 }));
}
const fullBrief=()=>({...chosen(),elements:Object.fromEntries(elementsFor(chosen()).map(key=>[key,$(elementId(key)).value])),details:Object.fromEntries(Object.keys(choicesNow()).map(key=>[key,$(detailId(key)).value]))});
const optionsShown=()=>JSON.stringify([...$('detailFields').querySelectorAll('select')].map(s=>[s.id,[...s.options].slice(1).map(o=>o.value)]));
const optionsWanted=()=>JSON.stringify(Object.entries(choicesNow()).map(([key,choices])=>[detailId(key),choices.map(c=>c.value)]));
// A browser may restore native select values without a change event after Back.
function syncRestoredBrief(){
 const keys=elementsFor(chosen()).map(elementId);
 const present=[...$('elementFields').querySelectorAll('select')].map(s=>s.id);
 const differs=JSON.stringify(keys)!==JSON.stringify(present)||optionsShown()!==optionsWanted();
 if(differs){showElements();showDetails();}
 const current=fullBrief();
 if(differs||(preview&&JSON.stringify(preview.brief)!==JSON.stringify(current)))invalidate();
}
addEventListener('pageshow',()=>{syncRestoredBrief();setTimeout(syncRestoredBrief,0);});
$('brief').addEventListener('change',e=>{if(e.target.id==='approved')return;if(['context','goal','friction'].includes(e.target.id)){showElements();showDetails();}invalidate();});
$('preview').addEventListener('click',()=>{invalidate();try{syncRestoredBrief();
 preview=previewBrief(fullBrief());
 $('previewOutput').textContent=JSON.stringify(preview,null,2);$('approved').disabled=false;$('status').textContent='Only these choices will be used. Nothing leaves your browser.';
 }catch{$('status').textContent='Choose a valid brief.';}});
$('approved').addEventListener('change',()=>{$('generate').disabled=!preview||!$('approved').checked;draft=null;hideMeasurement();hideContext();$('ideas').replaceChildren();$('export').disabled=true;$('exportReview').disabled=true;});
// On a phone the results start below the form, so go to them, also when no template fits.
function showResults(){$('resultsTitle').focus({preventScroll:true});$('resultsTitle').scrollIntoView({block:'start'});}
$('brief').addEventListener('submit',e=>{e.preventDefault();$('exportStatus').textContent='';try{syncRestoredBrief();
 draft=localDraft(approveBrief(preview,$('approved').checked));$('ideas').replaceChildren();showMeasurement(draft.measurement);showContext(draft.context);
 for(const idea of draft.ideas)$('ideas').append(ideaCard(idea));
 const n=draft.ideas.length,out=countRuledOut(draft.brief);$('status').textContent=n+(n===1?' template hypothesis':' template hypotheses')+' generated locally, ordered by '+(draft.ideas.some(i=>i.tailoring.matchedAnswers.length)?'fit with your answers, then effort':'estimated effort')+'; no AI call.'+(out?' '+out+(out===1?' template was':' templates were')+' left out because of what is missing or what your team can change.':'');$('export').disabled=false;$('exportReview').disabled=false;
 }catch(error){draft=null;hideMeasurement();hideContext();$('ideas').replaceChildren();$('export').disabled=true;$('exportReview').disabled=true;$('status').textContent=error.message==='NO_APPLICABLE_TEMPLATE'?'No template fits, because every idea needs something you marked as missing or more than your team can change. Change one of those answers or try another friction.':'Show and approve your choices before generating.';}showResults();});
$('export').addEventListener('click',()=>{if(!draft)return;const file=new Blob([JSON.stringify(draft,null,2)],{type:'application/json'});const url=URL.createObjectURL(file);const link=document.createElement('a');link.href=url;link.download='liftharrier-draft.json';link.click();setTimeout(()=>URL.revokeObjectURL(url),1000);$('exportStatus').textContent='JSON export prepared.';});
$('exportReview').addEventListener('click',()=>{if(!draft)return;const file=new Blob([reviewPacket(draft)],{type:'text/markdown;charset=utf-8'});const url=URL.createObjectURL(file);const link=document.createElement('a');link.href=url;link.download='liftharrier-review.md';link.click();setTimeout(()=>URL.revokeObjectURL(url),1000);$('exportStatus').textContent='Unreviewed practitioner packet prepared.';});
showElements();
showDetails();
invalidate();
