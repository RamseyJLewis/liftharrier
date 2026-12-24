// Runs inside the generated review page, after the shared CSV and progress code. No network and no browser storage.
(() => {
  'use strict';
  const data = JSON.parse(document.getElementById('data').textContent);
  const $ = id => document.getElementById(id);
  const make = (tag, text) => { const e = document.createElement(tag); e.textContent = text; return e; };
  const scoreKeys = data.rubric.map(r => r.key);
  const blank = () => ({ scores: Object.fromEntries(scoreKeys.map(k => [k, ''])), notes: '' });
  let answers = data.rows.map(blank), current = 0, unsaved = false, importing = false;

  // The same completeness rules as the importer in worksheet.mjs.
  const needsNote = a => scoreKeys.some(k => a.scores[k] === '0' || a.scores[k] === '1');
  function missing(a) {
    const open = data.rubric.filter(r => a.scores[r.key] === '').map(r => r.label);
    if (needsNote(a) && a.notes.trim() === '') open.push('Note');
    return open;
  }
  const complete = a => missing(a).length === 0;

  function facts(row) {
    const c = row.content;
    return [
      ['Page type', data.names[c.pageType]], ['Goal', data.names[c.goal]], ['Suspected friction', data.names[c.suspectedFriction]],
      ['Control', c.control], ['Variant', c.variant], ['Metrics', c.primaryMetric + ' (primary), ' + c.secondaryMetric + ' (diagnostic)'],
      ['Estimated effort', c.effort], ['Check the reason', c.reasonCheck], ['Confirm first', c.confirmFirst], ['Guardrail', c.guardrail]
    ];
  }

  function showProgress() {
    const done = answers.filter(complete).length, open = missing(answers[current]);
    $('progress').value = done;
    $('progressText').textContent = done + ' of ' + answers.length + ' ideas complete';
    $('open').textContent = open.length ? 'Still needed for this idea: ' + open.join(', ') + '.' : 'This idea is complete.';
    $('noteHint').textContent = needsNote(answers[current]) ? 'Required, because a score is below 2.' : 'Optional unless a score is below 2.';
    $('notes').required = needsNote(answers[current]);
    $('finish').disabled = done !== answers.length;
    $('nextOpen').disabled = done === answers.length;
  }

  function show(index, moveFocus) {
    current = index;
    const row = data.rows[index], answer = answers[index];
    $('position').textContent = 'Idea ' + (index + 1) + ' of ' + data.rows.length;
    $('title').textContent = row.content.title;
    $('hypothesis').textContent = row.content.hypothesis;
    $('facts').replaceChildren(...facts(row).flatMap(([k, v]) => [make('dt', k), make('dd', v)]));
    $('plan').replaceChildren(...data.plans[row.content.goal].map(x => make('li', x)));
    for (const r of data.rubric) for (const score of ['0', '1', '2']) $(r.key + score).checked = answer.scores[r.key] === score;
    $('notes').value = answer.notes;
    $('previous').disabled = index === 0;
    $('next').disabled = index === data.rows.length - 1;
    showProgress();
    if (moveFocus) { $('title').focus({ preventScroll: true }); $('idea').scrollIntoView({ block: 'start' }); }
  }

  for (const r of data.rubric) {
    const group = document.createElement('fieldset');
    group.append(make('legend', r.label + ': ' + r.question));
    r.anchors.forEach((text, score) => {
      const label = document.createElement('label'), input = document.createElement('input');
      input.type = 'radio'; input.name = r.key; input.id = r.key + score; input.value = String(score);
      input.addEventListener('change', () => { answers[current].scores[r.key] = input.value; edited(); });
      label.append(input, make('span', score + '. ' + text));
      group.append(label);
    });
    $('scores').append(group);
  }

  $('notes').maxLength = MAX_NOTE;
  $('notes').addEventListener('input', () => { answers[current].notes = $('notes').value; edited(); });
  $('previous').addEventListener('click', () => show(current - 1, true));
  $('next').addEventListener('click', () => show(current + 1, true));
  $('nextOpen').addEventListener('click', () => {
    for (let step = 1; step <= answers.length; step++) {
      const index = (current + step) % answers.length;
      if (!complete(answers[index])) { show(index, true); return; }
    }
  });

  function download(state) {
    const rows = data.rows.map((row, i) => [row.rowId, ...data.contentKeys.map(k => row.content[k]), ...scoreKeys.map(k => answers[i].scores[k]), answers[i].notes]);
    const url = URL.createObjectURL(new Blob([toCsv([data.columns, ...rows])], { type: 'text/csv;charset=utf-8' }));
    const link = document.createElement('a');
    link.href = url; link.download = ['liftharrier-review', data.set, data.reviewer, state].join('-') + '.csv'; link.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    unsaved = false;
  }
  $('save').addEventListener('click', () => { download('progress'); $('status').textContent = 'Progress file prepared. Open it here later to continue.'; });
  $('finish').addEventListener('click', () => { download('complete'); $('status').textContent = 'Finished review prepared. Send this file back.'; });

  // Opening a file must never cost the reviewer work. Only the latest chosen file counts, any edit made
  // meanwhile cancels it, and replacing different answers needs a yes. The page cannot know whether a
  // download was really kept, so it asks even after a save.
  let latestImport = 0, waiting = null;
  const say = text => { $('status').textContent = text; };
  const same = (a, b) => a.notes === b.notes && scoreKeys.every(k => a.scores[k] === b.scores[k]);
  function dropImport() { latestImport++; waiting = null; $('confirm').hidden = true; }
  function edited() {
    unsaved = true;
    if (importing || waiting) { importing = false; dropImport(); say('You changed an answer, so the file was not opened. Your answers are kept.'); }
    showProgress();
  }
  function replaceAnswers(incoming, moveFocus) {
    answers = incoming; unsaved = false;
    const open = answers.findIndex(a => !complete(a));
    show(open < 0 ? 0 : open, moveFocus);
    say('Progress file opened.');
  }
  $('load').addEventListener('change', async () => {
    const [file] = $('load').files;
    if (!file) return;
    $('load').value = ''; // Now, not later: clearing after the read could drop a newer choice.
    dropImport(); say('Opening the file.');
    const mine = latestImport;
    importing = true;
    let incoming = null;
    try {
      if (file.size > MAX_CSV) throw Error(NOT_THESE_IDEAS);
      incoming = restoreAnswers(parseCsv(await file.text()), data, sameFields);
    } catch { /* Reported below, unless a newer choice or an edit has replaced this import. */ }
    if (mine !== latestImport) return;
    importing = false;
    if (!incoming) { say('That file could not be read or does not match these ideas, so nothing was changed.'); return; }
    const lost = answers.filter((a, i) => !same(a, blank()) && !same(a, incoming[i])).length;
    if (lost === 0) { replaceAnswers(incoming, false); return; }
    waiting = incoming;
    say('');
    $('confirmText').textContent = 'The file has different answers for ' + lost + (lost === 1 ? ' idea' : ' ideas') + ' you have already worked on. Opening it replaces your current answers.';
    $('confirm').hidden = false;
    $('keep').focus();
  });
  $('keep').addEventListener('click', () => { dropImport(); say('Your answers are kept. The file was not opened.'); $('load').focus(); });
  $('replace').addEventListener('click', () => { const incoming = waiting; dropImport(); replaceAnswers(incoming, true); });
  addEventListener('beforeunload', e => { if (unsaved) e.preventDefault(); });
  show(0, false);
})();
