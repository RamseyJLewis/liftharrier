// The unreleased workspace page. All rules live in the modules below. This file only shows them.
import { describeElement, describeReasonCheck } from './core.mjs';
import { CONTEXT_SCHEMA, ORDER_RULES, PAGE_FACTS, assumptionsFor, elementsAsked, factsAsked, keepSeen, opportunities, problemsFor, situationFor, validateContext } from './opportunities.mjs';
import { ASSISTANTS, MAX_ANSWER_BYTES, portablePrompt, readAnswer } from './portable.mjs';
import { MAX_BACKLOG_BYTES, OWN_FIELDS, STATUSES, addImportedIdea, addTemplateIdea, moveItem, parseBacklog, removeItem, serializeBacklog, ticket, ticketsJson, ticketsMarkdown, updateItem } from './backlog.mjs';
import { ownTextProblem, tidy } from './plain-data.mjs';
import { PERSON_CHECKS } from './text-policy.mjs';

const $ = id => document.getElementById(id);
const elt = (tag, text, attributes = {}) => { const e = document.createElement(tag); if (text !== undefined) e.textContent = text; for (const [k, v] of Object.entries(attributes)) e.setAttribute(k, v); return e; };
const box = (className, ...content) => { const e = document.createElement('div'); e.className = className; e.append(...content); return e; };
const say = (id, text, error = false) => { $(id).textContent = text; $(id).classList.toggle('error', error); };
const facts = rows => { const dl = elt('dl'); dl.className = 'hx-facts'; dl.append(...rows.flatMap(([label, value]) => [elt('dt', label), elt('dd', value)])); return dl; };
const part = (name, ...content) => box('hx-part', elt('h4', name), box('', ...content));
const bullets = items => { const ul = elt('ul'); ul.className = 'hx-list'; ul.append(...items.map(x => elt('li', x))); return ul; };
const button = (text, act, label) => { const b = elt('button', text, { type: 'button', ...(label ? { 'aria-label': label } : {}) }); b.className = 'hx-btn'; b.addEventListener('click', act); return b; };
const OWN_PROBLEMS = { TOO_LONG: 'is too long', HIDDEN_TEXT: 'has hidden characters', CONTACT_OR_LINK: 'has a web address, an email address or an @ sign', LONG_NUMBER: 'has a long number that may belong to a person', LOOKS_LIKE_A_KEY: 'has a long code that may be a key', INVALID_TEXT: 'is not text' };

let items = [], unsaved = false, seen = {}, askAgain = false, shown = null, prompt = null, answer = null;

/* The form */
function field(id, label, control) { control.id = id; const l = elt('label', label); l.htmlFor = id; return box('hx-field', l, control); }
function choice(id, label, options, kept) {
  const select = elt('select'); select.append(...options.map(([value, text]) => { const o = elt('option', text); o.value = value; return o; }));
  select.value = options.some(([value]) => value === kept) ? kept : options[0][0]; return field(id, label, select);
}
const page = () => ({ context: $('context').value, goal: $('goal').value });
const valuesIn = id => Object.fromEntries([...$(id).querySelectorAll('select')].map(s => [s.id, s.value]));
const LEVELS = [['', 'Not a problem, or not sure'], ['none', 'I think so, without evidence'], ['qualitative', 'Yes, from interviews or user tests'], ['analytics', 'Yes, from analytics'], ['prior-test', 'Yes, from an earlier experiment']];
const markedProblems = () => Object.fromEntries(problemsFor(page()).map(p => [p.value, $('problem-' + p.value).value]).filter(([, level]) => level));
function showElements() {
  const kept = valuesIn('elementFields'), keys = elementsAsked(page(), markedProblems());
  $('elementFields').replaceChildren(...keys.map(key => choice('element-' + key, describeElement(key), [['unknown', 'Not sure'], ['present', 'Yes, it is there'], ['absent', 'No, it is missing']], kept['element-' + key])));
  $('elements').hidden = keys.length === 0;
}
const FIRST_FACTS = 3;
function showForm() {
  const problems = valuesIn('problemFields'), situation = valuesIn('situationFields');
  $('problemFields').replaceChildren(...problemsFor(page()).map(p => choice('problem-' + p.value, p.label, LEVELS, problems['problem-' + p.value])));
  const words = Object.fromEntries([...document.querySelectorAll('[id^=fact-]')].map(e => [e.id, e.value])), asked = factsAsked(page());
  const wording = key => { const { label, max } = PAGE_FACTS[key], id = 'fact-' + key, control = max > 120 ? elt('textarea', undefined, { rows: 2 }) : elt('input', undefined, { type: 'text' }); control.maxLength = max; control.autocomplete = 'off'; control.value = words[id] ?? ''; return field(id, label, control); };
  $('factFields').replaceChildren(...asked.slice(0, FIRST_FACTS).map(wording)); $('moreFactFields').replaceChildren(...asked.slice(FIRST_FACTS).map(wording));
  $('situationFields').replaceChildren(...situationFor(page()).map(s => choice('situation-' + s.key, s.question, [['unknown', 'Not sure'], ...s.choices.map(c => [c.value, c.label])], situation['situation-' + s.key])));
  showElements();
}

function readForm() {
  const own = {}; let first = null;
  for (const key of factsAsked(page())) {
    const { label, max } = PAGE_FACTS[key], input = $('fact-' + key), text = tidy(input.value), problem = ownTextProblem(text, max);
    input.removeAttribute('aria-invalid'); if (problem) { input.setAttribute('aria-invalid', 'true'); first ??= { input, text: '“' + label + '” ' + OWN_PROBLEMS[problem] + '. Remove that part.' }; }
    own[key] = text;
  }
  if (first) throw Object.assign(Error('OWN_TEXT'), first);
  const problems = markedProblems(), statements = assumptionsFor(page(), problems).map(a => a.templateId);
  if (!Object.keys(problems).length) throw Object.assign(Error('NO_PROBLEM'), { input: $('problemFields').querySelector('select'), text: 'Mark at least one problem first.' });
  const elements = Object.fromEntries(elementsAsked(page(), problems).map(k => [k, $('element-' + k).value]));
  const clash = Object.keys(own).find(key => own[key] && elements[PAGE_FACTS[key].shows] === 'absent');
  if (clash) throw Object.assign(Error('PAGE_CONFLICT'), { input: $('element-' + PAGE_FACTS[clash].shows), text: 'You copied “' + PAGE_FACTS[clash].label + '”, but you also say that this part is missing. Change one of them.' });
  return validateContext({ schema: CONTEXT_SCHEMA, ...page(), problems, situation: Object.fromEntries(situationFor(page()).map(s => [s.key, $('situation-' + s.key).value])), elements, page: own, seen: Object.fromEntries(Object.entries(seen).filter(([id]) => statements.includes(id))) });
}
function formError(id, error) { say(id, error.text ?? 'Check your answers on this page.', true); const closed = error.input?.closest('details:not([open])'); if (closed) closed.open = true; error.input?.focus(); }

function edited(id) {
  const before = Object.keys(seen).length; seen = keepSeen(seen, id, page(), markedProblems()); askAgain ||= Object.keys(seen).length < before;
  if (shown || prompt || answer) clearResults(true);
}
// Any edit makes earlier ideas, the prompt and an imported answer out of date.
function clearResults(changed) {
  const had = shown || prompt || answer; shown = null; clearPrompt();
  $('ideasBody').hidden = true; $('ideas').replaceChildren();
  say('status', changed && had ? 'Your answers changed. Choose “Show ideas” again.' + (askAgain ? ' You will be asked again what is true on your page.' : '') : ''); if (!changed) askAgain = false; say('chatStatus', changed && had ? 'Your answers changed. Write the prompt again.' : '');
}
function clearPrompt() { prompt = null; $('prompt').textContent = 'No prompt yet.'; $('promptChecked').checked = false; $('promptChecked').disabled = true; $('copyPrompt').disabled = $('savePrompt').disabled = true; clearAnswer(); }
function clearAnswer() { answer = null; $('answerBody').hidden = true; $('imported').replaceChildren(); $('rejected').replaceChildren(); }

$('brief').addEventListener('change', e => { if (['context', 'goal'].includes(e.target.id)) showForm(); else if (e.target.id.startsWith('problem-')) showElements(); edited(e.target.id); });
$('brief').addEventListener('input', e => { if (e.target.id.startsWith('fact-')) edited(e.target.id); });
$('brief').addEventListener('submit', e => {
  e.preventDefault(); clearResults(false); showView('ideas');
  let ctx; try { ctx = readForm(); } catch (error) { return formError('status', error); }
  showIdeas(ctx); goTo('ideasTitle');
});
function showIdeas(ctx) {
  shown = opportunities(ctx);
  $('unanswered').textContent = shown.unanswered.length ? 'No idea fits these problems within your limits: ' + shown.unanswered.map(p => p.label.toLowerCase()).join('; ') + '.' : '';
  $('ideas').replaceChildren(...shown.ideas.map(templateCard)); $('ideasBody').hidden = false;
  $('setAside').hidden = !shown.setAside.length; $('setAsideList').replaceChildren(...shown.setAside.map(o => { const li = elt('li'); li.append(elt('strong', o.title), assumption(o.templateId, o.title, o.assumption)); return li; }));
  const n = shown.ideas.length; say('status', n + (n === 1 ? ' idea' : ' ideas') + ' from fixed templates. They are proposals to review, not results.');
}
// The person's own look at the page. LiftHarrier can't check the answer.
function assumption(templateId, title, statement) {
  const row = choice('seen-' + templateId.replace('/', '-'), 'Is this true on your page? ' + statement, [['', 'Not checked'], ['yes', 'Yes'], ['no', 'No']], seen[templateId] ?? ''), select = row.querySelector('select');
  select.addEventListener('change', () => {
    const { [templateId]: _, ...others } = seen; seen = select.value ? { ...others, [templateId]: select.value } : others;
    const had = prompt || answer; clearPrompt(); showIdeas(readForm()); $(select.id).focus();
    say('status', (seen[templateId] === 'no' ? '“' + title + '” was set aside.' : 'The order was updated.') + (had ? ' Write the prompt for your AI chat again.' : ''));
  });
  return row;
}

/* Cards */
function heading(card, id, text) { const h = elt('h3', text); h.id = id; card.setAttribute('aria-labelledby', id); return h; }
const example = e => { const b = box('example', elt('p', 'Invented example: ' + e.about + '. Replace it with your own wording.'), facts([['Now', e.control], ['New version', e.variant]])); if (e.ownerCheck) b.append(elt('p', e.ownerCheck)); return b; };
function details(idea) { const d = elt('details'); d.append(elt('summary', 'How to measure it'), facts([['Metrics', idea.primaryMetric + ' (primary), ' + idea.secondaryMetric + ' (diagnostic)'], ['Guardrail', idea.experiment.guardrail], ['Check the reason', describeReasonCheck(idea.experiment.reasonCheck) + '. Proposed and not verified.']])); return d; }
function addButton(title, add) {
  const b = button('Add to backlog', () => {
    try { items = add(); unsaved = true; showBacklog(); b.textContent = 'In your backlog'; b.setAttribute('aria-label', 'In your backlog: ' + title); b.setAttribute('aria-disabled', 'true'); note.textContent = 'Added.'; } catch (error) { note.textContent = { ALREADY_THERE: 'This idea is already in your backlog.', BACKLOG_FULL: 'Your backlog is full. Remove an idea first.', REVIEW_REQUIRED: 'Confirm first that you checked this idea.' }[error.message] ?? 'This idea could not be added.'; }
  }, 'Add to backlog: ' + title), note = elt('span', '', { role: 'status' });
  return [b, note];
}
function templateCard(o) {
  const card = elt('article'), { idea } = o; card.className = 'hx-reading hx-sheet';
  card.append(box('hx-answer', heading(card, 'idea-' + o.order, o.order + '. ' + idea.title), elt('p', idea.hypothesis)),
    part('Why here', bullets(o.reasons)),
    part('The change', facts([...o.facts.map(f => ['Your page: ' + f.label.toLowerCase(), f.text]), ['New version', idea.variant]]), ...(idea.tailoring.example ? [example(idea.tailoring.example)] : [])),
    part('Next step', assumption(o.templateId, idea.title, idea.experiment.prerequisite), elt('p', idea.experiment.nextStep)),
    details(idea), box('card-actions no-print', ...addButton(idea.title, () => addTemplateIdea(items, shown.context, o.templateId))));
  return card;
}
function importedCard(entry, i) {
  const card = elt('article'), { idea } = entry; card.className = 'hx-reading hx-sheet';
  const tick = elt('input', undefined, { type: 'checkbox', id: 'checked-' + i }), label = elt('label', undefined, { for: 'checked-' + i }); label.className = 'approval'; label.append(tick, ' I checked this idea, and everything in the list above is true.');
  card.append(box('hx-answer', heading(card, 'imported-' + i, idea.title), elt('p', idea.hypothesis)),
    part('Written by', elt('p', (answer.provenance.assistant === 'unstated' ? 'An AI chat' : ASSISTANTS[answer.provenance.assistant] + ', as you said') + '. LiftHarrier did not write it and checked only for known bad wording.')),
    part('The change', facts([['New version', idea.variant], ['Problem', problemsFor(answer.context).find(p => p.value === entry.problem).label], ['Estimated effort', idea.effort + ', according to the chat'], ['Confirm first', idea.experiment.prerequisite]])),
    details(idea), box('card-actions no-print', label, ...addButton(idea.title, () => addImportedIdea(items, answer.context, entry, answer.provenance, tick.checked))));
  return card;
}

/* Your AI chat */
$('writePrompt').addEventListener('click', () => {
  clearPrompt(); let ctx; try { ctx = readForm(); } catch (error) { return formError('chatStatus', error); }
  prompt = { ...portablePrompt(ctx), context: ctx }; $('prompt').textContent = prompt.text; $('promptChecked').disabled = false; say('chatStatus', 'Read the prompt before you copy it. Nothing has been sent.');
});
$('promptChecked').addEventListener('change', () => { $('copyPrompt').disabled = $('savePrompt').disabled = !prompt || !$('promptChecked').checked; });
$('copyPrompt').addEventListener('click', async () => { if (!prompt) return; try { await navigator.clipboard.writeText(prompt.text); say('chatStatus', 'Prompt copied. Paste it into your AI chat.'); } catch { say('chatStatus', 'Your browser did not allow copying. Save the prompt as a text file, or select the text and copy it.', true); } });
$('savePrompt').addEventListener('click', () => { if (prompt) save('liftharrier-prompt.txt', prompt.text, 'text/plain'); });
$('assistant').append(...Object.entries(ASSISTANTS).map(([value, text]) => { const o = elt('option', text); o.value = value; return o; }));
$('assistant').addEventListener('change', clearAnswer);
$('answer').addEventListener('input', clearAnswer);
const ANSWER_ERRORS = { EMPTY_ANSWER: 'Paste the answer first.', ANSWER_TOO_LARGE: 'The answer is larger than ' + MAX_ANSWER_BYTES / 1024 + ' KB. Paste only the JSON part.', SEVERAL_BLOCKS: 'The answer has several code blocks. Paste only the one with the ideas.', NOT_JSON: 'The answer is not complete JSON. Copy it again, or ask the chat to reply with the JSON object only.', WRONG_FORMAT: 'The answer does not follow the requested form. Ask the chat to use exactly the form in the prompt.', OTHER_BRIEF: 'This answer belongs to other answers about the page. Go back to those answers, or use a new prompt.' };
$('readAnswer').addEventListener('click', () => {
  clearAnswer(); let ctx; try { ctx = readForm(); } catch (error) { return formError('chatStatus', error); }
  let read; try { read = readAnswer($('answer').value, ctx, $('assistant').value); } catch (error) { say('chatStatus', ANSWER_ERRORS[error.message] ?? 'The answer could not be read.', true); $('answer').focus(); return; }
  answer = { ...read, context: ctx };
  $('rejected').replaceChildren(...(read.rejected.length ? [elt('p', read.rejected.length + (read.rejected.length === 1 ? ' idea was' : ' ideas were') + ' left out. You can ask the chat to fix this:'), ...read.rejected.map(r => box('', elt('p', 'Idea ' + r.number), bullets(r.reasons)))] : []));
  $('personChecks').hidden = !read.accepted.length; $('imported').replaceChildren(...read.accepted.map(importedCard)); $('answerBody').hidden = false;
  say('chatStatus', read.accepted.length + (read.accepted.length === 1 ? ' idea' : ' ideas') + ' to review. None is approved.'); goTo('reviewTitle');
});
$('personChecksList').append(...PERSON_CHECKS.map(c => elt('li', c)));

/* Backlog */
function itemCard(item, index) {
  const t = ticket(item), li = elt('li'), card = elt('article'), name = item.id + ', ' + t.title; card.className = 'hx-reading hx-sheet';
  const status = choice('status-' + item.id, 'Status', Object.entries(STATUSES), item.status), error = elt('p', '', { role: 'status', id: 'error-' + item.id }); error.className = 'hx-message';
  status.querySelector('select').addEventListener('change', e => { items = updateItem(items, item.id, { status: e.target.value }); changed(); });
  const own = Object.entries(OWN_FIELDS).map(([key, { label, max }]) => {
    const area = elt('textarea', item.own[key], { rows: key === 'notes' ? 3 : 2, maxlength: max, 'aria-describedby': 'error-' + item.id });
    area.addEventListener('input', () => { unsaved = true; });
    area.addEventListener('change', () => { const text = tidy(area.value), problem = ownTextProblem(text, max); area.removeAttribute('aria-invalid'); error.textContent = ''; if (problem) { area.setAttribute('aria-invalid', 'true'); error.textContent = '“' + label + '” ' + OWN_PROBLEMS[problem] + '. This text is not kept until you remove that part.'; return; } items = updateItem(items, item.id, { own: { [key]: text } }); changed(); });
    return field(key + '-' + item.id, label, area);
  });
  const move = step => { if (!complete()) return; const next = moveItem(items, item.id, step); if (next === items) return; items = next; changed(); showBacklog(); $((step < 0 ? 'up-' : 'down-') + item.id).focus(); };
  const up = button('Move up', () => move(-1), 'Move up: ' + name), down = button('Move down', () => move(1), 'Move down: ' + name); up.id = 'up-' + item.id; down.id = 'down-' + item.id;
  if (index === 0) up.setAttribute('aria-disabled', 'true'); if (index === items.length - 1) down.setAttribute('aria-disabled', 'true');
  const idText = elt('p', item.id + ', ' + t.source.writtenBy); idText.className = 'item-id';
  card.append(box('hx-answer', idText, heading(card, 'item-' + item.id, t.title), elt('p', t.hypothesis)),
    part('Problem', bullets(t.problems.map(p => p.label + ' (' + p.evidence.toLowerCase() + ')'))),
    part('Your version', box('item-fields', facts([['Idea', t.variant]]), status, ...own, error)),
    part('Ready when', bullets(t.checks)),
    box('card-actions no-print', up, down, button('Remove', () => { if (!complete(card)) return; if (!removeReady(item.id)) return; items = removeItem(items, item.id); changed(); showBacklog(); goTo('backlogTitle'); say('backlogStatus', name + ' was removed.'); }, 'Remove: ' + name)));
  li.append(card); return li;
}
// Removing can't be undone, so the first press only asks.
let removing = null;
function removeReady(id) { if (removing === id) { removing = null; return true; } removing = id; say('backlogStatus', 'Press “Remove” again to delete ' + id + ' and your notes on it. To keep it out of the export only, set its status to “Dropped”.'); return false; }
function changed() { unsaved = true; removing = null; say('backlogStatus', ''); counts(); }
function counts() { $('backlogCount').textContent = items.length; $('backlogEmpty').hidden = items.length > 0; $('saveBacklog').disabled = items.length === 0; $('exportMarkdown').disabled = $('exportJson').disabled = !items.some(i => i.status !== 'dropped'); }
function showBacklog() { $('items').replaceChildren(...items.map(itemCard)); counts(); }
// A rejected note exists only on the page, so a file must not leave it out without a word.
// except names a card that is about to be removed, whose text doesn't matter any more.
function complete(except) { const bad = [...$('items').querySelectorAll('[aria-invalid=true]')].find(e => !except?.contains(e)); if (!bad) return true; bad.focus(); say('backlogStatus', 'Fix the marked text first. Otherwise it would be lost.', true); return false; }
function save(name, text, type) { const url = URL.createObjectURL(new Blob([text], { type: type + ';charset=utf-8' })), link = elt('a', undefined, { href: url, download: name }); link.click(); setTimeout(() => URL.revokeObjectURL(url), 1000); }
$('saveBacklog').addEventListener('click', () => { if (!complete()) return; save('liftharrier-backlog.json', serializeBacklog(items), 'application/json'); unsaved = false; say('backlogStatus', 'Backlog file prepared. Check that your browser saved it.'); });
$('exportMarkdown').addEventListener('click', () => { if (!complete()) return; save('liftharrier-tickets.md', ticketsMarkdown(items), 'text/markdown'); say('backlogStatus', 'Markdown tickets prepared. They are unreviewed.'); });
$('exportJson').addEventListener('click', () => { if (!complete()) return; save('liftharrier-tickets.json', ticketsJson(items), 'application/json'); say('backlogStatus', 'JSON tickets prepared. They are unreviewed. This file can’t be reopened here.'); });
$('openBacklog').addEventListener('change', async e => {
  const input = e.target, file = input.files[0]; if (!file) return;
  try {
    if (items.length) throw Error('NOT_EMPTY');
    if (file.size > MAX_BACKLOG_BYTES) throw Error('BACKLOG_TOO_LARGE');
    const text = await file.text(), opened = parseBacklog(text);
    if (items.length) throw Error('NOT_EMPTY');
    items = opened; unsaved = false; showBacklog(); say('backlogStatus', items.length + (items.length === 1 ? ' idea' : ' ideas') + ' opened.');
  } catch (error) { say('backlogStatus', { NOT_EMPTY: 'Save and remove the ideas in this list first, or open the file in a new tab. Nothing was replaced.', BACKLOG_TOO_LARGE: 'This file is too large to be a backlog.', NOT_JSON: 'This file is not a LiftHarrier backlog.', OTHER_VERSION: 'This file is from another LiftHarrier version or is a ticket export. Only a saved backlog can be opened.' }[error.message] ?? 'This backlog was changed outside LiftHarrier or is damaged, so it was not opened.', true); }
  input.value = '';
});
addEventListener('beforeunload', e => { if (unsaved && items.length) e.preventDefault(); });

/* Views */
const views = ['ideas', 'chat', 'backlog'];
function showView(name) { for (const v of views) { $(v + 'View').hidden = v !== name; document.querySelector('[data-view=' + v + ']').setAttribute('aria-pressed', String(v === name)); } $('work').hidden = name === 'backlog'; if (name === 'backlog') showBacklog(); }
function goTo(id) { $(id).focus({ preventScroll: true }); $(id).scrollIntoView({ block: 'start' }); }
for (const v of views) document.querySelector('[data-view=' + v + ']').addEventListener('click', () => { if ($('backlogView').hidden || complete()) showView(v); });
$('orderRules').append(...ORDER_RULES.map(r => elt('li', r)));
// A browser may restore old form values after Back without a change event.
addEventListener('pageshow', e => { if (e.persisted) return; setTimeout(() => { showForm(); clearResults(false); }, 0); });
showForm(); counts();
