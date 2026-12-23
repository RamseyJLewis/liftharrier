// Offline practitioner worksheet; no provider, customer data or automated score.
import {approveBrief,previewBrief,localDraft} from '../demo/core.mjs';
import {pathToFileURL} from 'node:url';
export const RUBRIC=Object.freeze([
 {key:'contextFit',question:'Does this variant fit the declared page and a verified element?'},
 {key:'goalFit',question:'Do the hypothesis and metric address the stated objective?'},
 {key:'mechanism',question:'Is the rationale plausible and falsifiable, not a claim of lift?'},
 {key:'feasibility',question:'Could a practitioner implement a distinct, testable variant safely?'},
 {key:'measurement',question:'Is the participant-level success definition actionable after QA?'},
 {key:'risk',question:'Are dependencies, uncertainty and harm/guardrail risks clear?'}
].map(Object.freeze));
export function buildEvaluationCorpus(){
 const entries=[];
 for(const context of ['ecommerce','saas','content'])for(const goal of ['conversion','engagement','lead'])for(const friction of ['clarity','trust','effort']){
  const brief={context,goal,friction,evidence:'none'};
  const d=localDraft(approveBrief(previewBrief(brief),true));
  for(const idea of d.ideas)entries.push({
   id:[context,goal,friction,idea.id].join('/'),brief:{...brief},idea,measurement:d.measurement,
   applicability:'Element existence and telemetry are not observed; reviewer must confirm.',
   review:{status:'pending',scores:Object.fromEntries(RUBRIC.map(x=>[x.key,null])),notes:''}
  });
 }
 return {schema:'harrier-lift-evaluation/1',source:'offline-template',scale:{0:'fails',1:'needs revision',2:'acceptable'},rubric:RUBRIC,
  interpretation:'Human scores only. No observed conversion evidence, model quality claim or automatic release decision.',entries};
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href)console.log(JSON.stringify(buildEvaluationCorpus(),null,2));
