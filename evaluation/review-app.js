// Runs inside the generated review page, after the shared CSV code. No network and no browser storage.
(() => {
  'use strict';
  const data = JSON.parse(document.getElementById('data').textContent);
  const MAX_NOTE = 1000;
  const $ = id => document.getElementById(id);
  const make = (tag, text) => { const e = document.createElement(tag); e.textContent = text; return e; };
  const scoreKeys = data.rubric.map(r => r.key);
  const blank = () => ({ scores: Object.fromEntries(scoreKeys.map(k => [k, ''])), notes: '' });
  let answers = data.rows.map(blank), current = 0, unsaved = false;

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
      ['Estimated effort', c.effort], ['Confirm first', c.confirmFirst], ['Guardrail', c.guardrail]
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
      input.addEventListener('change', () => { answers[current].scores[r.key] = input.value; unsaved = true; showProgress(); });
      label.append(input, make('span', score + '. ' + text));
      group.append(label);
    });
    $('scores').append(group);
  }

  $('notes').maxLength = MAX_NOTE;
  $('notes').addEventListener('input', () => { answers[current].notes = $('notes').value; unsaved = true; showProgress(); });
  $('previous').addEventListener('click', () => show(current - 1, true));
  $('next').addEventListener('click', () => show(current + 1, true));
  $('nextOpen').addEventListener('click', () => {
    for (let step = 1; step <= answers.length; step++) {
      const index = (current + step) % answers.length;
      if (!complete(answers[index])) { show(index, true); return; }
    }
  });

  function download(name) {
    const rows = data.rows.map((row, i) => [row.rowId, ...data.contentKeys.map(k => row.content[k]), ...scoreKeys.map(k => answers[i].scores[k]), answers[i].notes.trim()]);
    const url = URL.createObjectURL(new Blob([toCsv([data.columns, ...rows])], { type: 'text/csv;charset=utf-8' }));
    const link = document.createElement('a');
    link.href = url; link.download = name; link.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    unsaved = false;
  }
  $('save').addEventListener('click', () => { download('liftharrier-review-' + data.set + '-progress.csv'); $('status').textContent = 'Progress file prepared. Open it here later to continue.'; });
  $('finish').addEventListener('click', () => { download('liftharrier-review-' + data.set + '-complete.csv'); $('status').textContent = 'Finished review prepared. Send this file back.'; });

  // Accept only a file made from exactly these ideas. Nothing changes if any part is wrong.
  function restore(text) {
    const [header, ...rows] = parseCsv(text), restored = new Map();
    if (!header || header.join('\n') !== data.columns.join('\n') || rows.length !== data.rows.length) throw Error();
    const known = new Map(data.rows.map(r => [r.rowId, r]));
    for (const cells of rows) {
      const row = known.get(cells[0]), values = cells.slice(1 + data.contentKeys.length);
      if (!row || restored.has(row.rowId) || cells.length !== data.columns.length || data.contentKeys.some((k, i) => cells[1 + i] !== row.content[k])) throw Error();
      const scores = values.slice(0, scoreKeys.length).map(v => v.trim()), notes = values[scoreKeys.length];
      if (scores.some(s => !/^[012]?$/.test(s)) || notes.length > MAX_NOTE) throw Error();
      restored.set(row.rowId, { scores: Object.fromEntries(scoreKeys.map((k, i) => [k, scores[i]])), notes });
    }
    return data.rows.map(r => restored.get(r.rowId));
  }
  $('load').addEventListener('change', async () => {
    const [file] = $('load').files;
    if (!file) return;
    try {
      if (file.size > MAX_CSV) throw Error();
      answers = restore(await file.text());
      unsaved = false;
      const open = answers.findIndex(a => !complete(a));
      show(open < 0 ? 0 : open, false);
      $('status').textContent = 'Progress file opened.';
    } catch { $('status').textContent = 'That file does not match these ideas, so nothing was changed.'; }
    $('load').value = '';
  });
  addEventListener('beforeunload', e => { if (unsaved) e.preventDefault(); });
  show(0, false);
})();
