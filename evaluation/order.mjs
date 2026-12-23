// Reviewers tire, so late ideas may be scored differently. Reviewers in a pair (R1 and R2, R3 and R4)
// get exactly opposite orders, which gives every idea the same average position within the pair.
import { createHash } from 'node:crypto';

export const REVIEWER = /^R[1-9]\d?$/;

export function orderFor(entries, reviewer) {
  if (!REVIEWER.test(reviewer)) throw Error('INVALID_REVIEWER');
  const number = Number(reviewer.slice(1)), pair = Math.ceil(number / 2);
  const key = e => createHash('sha256').update('order/' + pair + '/' + e.rowId).digest('hex');
  const ordered = entries.map(e => [key(e), e]).sort(([a], [b]) => a < b ? -1 : 1).map(([, e]) => e);
  return number % 2 ? ordered : ordered.reverse();
}
