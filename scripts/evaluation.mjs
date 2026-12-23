// Local evaluation commands. Reads and writes only the paths given on the command line.
//   node scripts/evaluation.mjs build <core|full> <new-folder>
//   node scripts/evaluation.mjs summarize <core|full> R1=<sheet.csv> [R2=<sheet.csv> ...]
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { buildCorpus } from '../evaluation/corpus.mjs';
import { readWorksheet, reviewerGuide, worksheetCsv } from '../evaluation/worksheet.mjs';
import { reviewPage } from '../evaluation/review-page.mjs';
import { summarize } from '../evaluation/summary.mjs';

const usage = 'Usage: evaluation.mjs build <core|full> <new-folder> | summarize <core|full> R1=<sheet.csv> [R2=<sheet.csv>]';
const [command, set, ...rest] = process.argv.slice(2);
try {
  if (command === 'build' && rest.length === 1) {
    const corpus = buildCorpus(set), [folder] = rest;
    await mkdir(folder);
    await writeFile(join(folder, 'worksheet.csv'), worksheetCsv(corpus), { flag: 'wx' });
    await writeFile(join(folder, 'review.html'), await reviewPage(corpus), { flag: 'wx' });
    await writeFile(join(folder, 'GUIDE.md'), reviewerGuide(corpus), { flag: 'wx' });
    console.log('Wrote review.html with ' + corpus.entries.length + ' ideas. Send it to each reviewer. For a spreadsheet instead, send worksheet.csv and GUIDE.md.');
  } else if (command === 'summarize' && rest.length > 0) {
    const corpus = buildCorpus(set), reviews = new Map();
    for (const argument of rest) {
      const at = argument.indexOf('='), id = argument.slice(0, at);
      if (at < 1 || reviews.has(id)) throw Error(usage);
      try { reviews.set(id, readWorksheet(await readFile(argument.slice(at + 1), 'utf8'), corpus)); }
      catch (error) { throw Error(id + ': ' + error.message + (error.problems ? '\n' + error.problems.slice(0, 20).join('\n') : '')); }
    }
    console.log(JSON.stringify(summarize(corpus, reviews), null, 2));
  } else throw Error(usage);
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
}
