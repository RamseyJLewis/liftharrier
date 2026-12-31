// Local evaluation commands. Reads and writes only the paths given on the command line.
//   node scripts/evaluation.mjs context <new-file.md>
//     Example briefs for a person to judge the optional context answers. Not part of any scoring set.
//   node scripts/evaluation.mjs build <core|full> <new-folder>     Writes copies for reviewers R1 and R2
//   node scripts/evaluation.mjs build <core|full> <new-folder> <2-10>
//   node scripts/evaluation.mjs summarize <core|full> R1=<sheet.csv> [R2=<sheet.csv> ...]
//   node scripts/evaluation.mjs release <core|full> R1=<sheet.csv> R2=<sheet.csv> [R1-final=<sheet.csv> R2-final=<sheet.csv>]
//     Final sheets hold the scores after a discussion. Exit code 1 means that the criterion is not met.
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { buildCorpus } from '../evaluation/corpus.mjs';
import { readWorksheet, reviewerGuide, worksheetCsv } from '../evaluation/worksheet.mjs';
import { reviewPage } from '../evaluation/review-page.mjs';
import { frozenNumber } from '../evaluation/frozen.mjs';
import { releaseCheck } from '../evaluation/release.mjs';
import { contextReview } from '../evaluation/context-cases.mjs';
import { summarize } from '../evaluation/summary.mjs';

const usage = 'Usage: evaluation.mjs context <new-file.md> | build <core|full> <new-folder> [reviewers, 2-10] | summarize <core|full> R1=<sheet.csv> [R2=<sheet.csv>] | release <core|full> R1=<sheet.csv> R2=<sheet.csv> [R1-final=<sheet.csv> R2-final=<sheet.csv>]';
const [command, set, ...rest] = process.argv.slice(2);
try {
  if (command === 'build' && (rest.length === 1 || rest.length === 2 && /^(?:[2-9]|10)$/.test(rest[1]))) {
    const corpus = buildCorpus(set), [folder, count = '2'] = rest;
    await mkdir(folder);
    for (let n = 1; n <= Number(count); n++) {
      await writeFile(join(folder, 'worksheet-R' + n + '.csv'), worksheetCsv(corpus, 'R' + n), { flag: 'wx' });
      await writeFile(join(folder, 'review-R' + n + '.html'), await reviewPage(corpus, 'R' + n), { flag: 'wx' });
    }
    await writeFile(join(folder, 'GUIDE.md'), reviewerGuide(corpus), { flag: 'wx' });
    console.log('Wrote ' + count + ' review pages with ' + corpus.entries.length + ' ideas each. Give each reviewer their own number: review-R1.html to the first, review-R2.html to the second. For a spreadsheet instead, send the worksheet with that number and GUIDE.md.\nSet digest: ' + corpus.digest + (frozenNumber(corpus) ? '\nThis is frozen set ' + frozenNumber(corpus) + '.' : '\nThis set is NOT frozen. Do not send it to reviewers.'));
  } else if (command === 'context' && set && rest.length === 0) {
    await writeFile(set, contextReview(), { flag: 'wx' });
    console.log('Wrote the context review. It is unscored and separate from the frozen scoring sets.');
  } else if ((command === 'summarize' || command === 'release') && rest.length > 0) {
    const corpus = buildCorpus(set), first = new Map(), final = new Map();
    for (const argument of rest) {
      const at = argument.indexOf('='), name = argument.slice(0, at), isFinal = command === 'release' && name.endsWith('-final');
      const id = isFinal ? name.slice(0, -'-final'.length) : name, reviews = isFinal ? final : first;
      if (at < 1 || reviews.has(id)) throw Error(usage);
      try { reviews.set(id, readWorksheet(await readFile(argument.slice(at + 1), 'utf8'), corpus)); }
      catch (error) { throw Error(name + ': ' + error.message + (error.problems ? '\n' + error.problems.slice(0, 20).join('\n') : '')); }
    }
    if (command === 'summarize') console.log(JSON.stringify(summarize(corpus, first), null, 2));
    else {
      // A reviewer who changed nothing needs no final sheet.
      if ([...final.keys()].some(id => !first.has(id))) throw Error(usage);
      const result = releaseCheck(corpus, first, new Map([...first, ...final]));
      console.log(JSON.stringify(result, null, 2));
      if (!result.qualityMet) process.exitCode = 1;
    }
  } else throw Error(usage);
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
}
