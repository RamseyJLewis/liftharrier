// Offline practitioner evaluation set. No provider, customer data or automatic quality score.
import { createHash } from 'node:crypto';
import { CONTEXTS, GOALS, FRICTIONS, approveBrief, describeReasonCheck, measurementContract, assembleProposals, localDraft, previewBrief, templateProposals } from '../demo/core.mjs';
import { TEMPLATES } from '../demo/templates.mjs';
import { RUBRIC, RUBRIC_VERSION } from '../demo/rubric.mjs';
import { CONTROLS } from './controls.mjs';

export const CORPUS_SCHEMA = 'harrier-lift-evaluation/3';
export const SETS = Object.freeze(['core', 'full']);
const digest = value => createHash('sha256').update(value).digest('hex');

// What a reviewer scores against. It is part of every row ID, so a sheet scored with another rubric
// or measurement plan is rejected even when the ideas are the same.
export const basisOf = (rubric, plans) => digest(JSON.stringify([CORPUS_SCHEMA, RUBRIC_VERSION, rubric, plans]));
const BASIS = basisOf(RUBRIC, CONTEXTS.flatMap(context => GOALS.map(goal => measurementContract({ context, goal, friction: 'clarity', evidence: 'none' }))));

// Split by template, not by row. Rows that share a template share wording,
// so placing them in both halves would leak the calibration answers into the reserve.
const splitOf = new Map(Object.values(TEMPLATES).flatMap(list => list.map((t, i) => [t.id, i % 3 === 0 ? 'calibration' : 'reserve'])));

function controlIdea(control) {
  // Real drafts always hold three ideas, so place the control beside two ordinary ones.
  const ideas = assembleProposals([control.proposal, ...templateProposals(control.brief).slice(1)], control.brief);
  return ideas.find(i => i.title === control.proposal.title);
}

const visible = (brief, idea) => ({
  pageType: brief.context, goal: brief.goal, suspectedFriction: brief.friction,
  title: idea.title, hypothesis: idea.hypothesis, control: idea.control, variant: idea.variant,
  primaryMetric: idea.primaryMetric, secondaryMetric: idea.secondaryMetric, effort: idea.effort,
  reasonCheck: describeReasonCheck(idea.experiment.reasonCheck),
  confirmFirst: idea.experiment.prerequisite, guardrail: idea.experiment.guardrail
});

// full: every idea for every brief. core: each template once, for a shorter first review.
export function buildCorpus(set = 'core', basis = BASIS) {
  if (!SETS.includes(set)) throw Error('INVALID_SET');
  const rows = [], seen = new Set();
  for (const context of CONTEXTS) for (const goal of GOALS) for (const friction of FRICTIONS) {
    const brief = { context, goal, friction, evidence: 'none' };
    for (const idea of localDraft(approveBrief(previewBrief(brief), true)).ideas) {
      const templateId = idea.attribution.templateId;
      if (set === 'core' && seen.has(templateId)) continue;
      seen.add(templateId);
      rows.push({ kind: 'template', group: templateId, split: splitOf.get(templateId), flaw: null, content: visible(brief, idea) });
    }
  }
  for (const control of CONTROLS) rows.push({ kind: 'control', group: control.id, split: 'control', flaw: control.flaw, content: visible(control.brief, controlIdea(control)) });
  // Content-derived IDs reveal neither template nor control, and sorting by them mixes the rows.
  const entries = rows.map(row => ({ rowId: digest(basis + JSON.stringify(row.content)).slice(0, 12), ...row })).sort((a, b) => a.rowId < b.rowId ? -1 : 1);
  if (new Set(entries.map(e => e.rowId)).size !== entries.length) throw Error('DUPLICATE_ROW');
  return { schema: CORPUS_SCHEMA, set, digest: digest(basis + JSON.stringify(entries.map(e => [e.rowId, e.content]))), entries };
}
