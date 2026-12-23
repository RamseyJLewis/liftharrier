// Builds one self-contained HTML file that a reviewer can open by double-clicking.
import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { GOALS } from '../demo/core.mjs';
import { RUBRIC } from '../demo/rubric.mjs';
import { orderFor } from './order.mjs';
import { COLUMNS, contentKeys, measurementNotes } from './worksheet.mjs';

const read = path => readFile(new URL(path, import.meta.url), 'utf8');
const hash = text => 'sha256-' + createHash('sha256').update(text).digest('base64');
const labels = { contextFit: 'Context fit', goalFit: 'Goal fit', mechanism: 'Reason', feasibility: 'Feasibility', measurement: 'Measurement', risk: 'Risk' };
const names = {
  ecommerce: 'E-commerce product page', saas: 'SaaS landing page', content: 'Content page',
  conversion: 'Conversion', engagement: 'Engagement', lead: 'Lead completion',
  clarity: 'Unclear primary call to action', trust: 'Insufficient reassurance', effort: 'High interaction effort'
};

export async function reviewPage(corpus, reviewer = 'R1') {
  const [template, app, csv, progress, base, extra] = await Promise.all([read('./review-page.html'), read('./review-app.js'), read('./csv.mjs'), read('./progress.mjs'), read('../demo/styles.css'), read('./review-page.css')]);
  // The page uses the importer's own CSV code. Only the export keyword is removed from these modules.
  const script = (csv + progress).replace(/^export /gm, '') + app, style = base + extra;
  if (/^\s*(?:import|export)\b/m.test(script) || /<\/script/i.test(script) || /<\/style/i.test(style)) throw Error('UNSAFE_REVIEW_PAGE');
  // Only what the reviewer should see. Templates, splits and controls stay out of the file.
  const data = {
    set: corpus.set, reviewer, columns: COLUMNS, contentKeys, names,
    rubric: RUBRIC.map(r => ({ key: r.key, label: labels[r.key], question: r.question, anchors: r.anchors })),
    plans: Object.fromEntries(GOALS.map(goal => [goal, measurementNotes(goal)])),
    rows: orderFor(corpus.entries, reviewer).map(({ rowId, content }) => ({ rowId, content }))
  };
  const values = {
    STYLE_HASH: hash(style), SCRIPT_HASH: hash(script), STYLE: style, SCRIPT: script,
    REVIEWER: reviewer, COUNT: String(corpus.entries.length), DATA: JSON.stringify(data).replaceAll('<', '\\u003c')
  };
  return template.replace(/\{\{([A-Z_]+)\}\}/g, (_, key) => values[key]);
}
