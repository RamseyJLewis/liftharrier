// Reads untrusted plain data without running accessors. Errors carry a fixed code and never repeat the value.
export function record(value, keys, code) {
  if (!value || typeof value !== 'object' || Array.isArray(value) || ![Object.prototype, null].includes(Object.getPrototypeOf(value))) throw Error(code);
  const d = Object.getOwnPropertyDescriptors(value), actual = Reflect.ownKeys(d);
  if (actual.length !== keys.length || actual.some(k => typeof k !== 'string' || !keys.includes(k) || !Object.hasOwn(d[k], 'value') || !d[k].enumerable)) throw Error(code);
  return Object.fromEntries(keys.map(k => [k, d[k].value]));
}
export function list(value, max, code) {
  if (!Array.isArray(value) || Object.getPrototypeOf(value) !== Array.prototype || value.length > max) throw Error(code);
  const d = Object.getOwnPropertyDescriptors(value);
  if (Reflect.ownKeys(d).length !== value.length + 1) throw Error(code);
  return Array.from({ length: value.length }, (_, i) => { if (!d[i] || !Object.hasOwn(d[i], 'value')) throw Error(code); return d[i].value; });
}

// A person's own words. The checks stop common slips such as an email address or a key. They cannot
// recognize every private detail, so the page also asks people to leave them out.
const PRIVATE = [
  ['CONTACT_OR_LINK', /@|:\/\/|\bwww\./i],
  ['LONG_NUMBER', /(?:\d[ ().\/-]?){8,}/],
  ['LOOKS_LIKE_A_KEY', /\b(?:sk|pk|rk|ghp|gho|github_pat|xox[a-z]|AKIA|AIza)[-_A-Za-z0-9]{8,}|[A-Za-z0-9_+\/=-]{32,}/]
];
export function ownTextProblem(value, max) {
  if (typeof value !== 'string') return 'INVALID_TEXT';
  if (value.length > max) return 'TOO_LONG';
  if (value !== value.trim() || /\p{C}|\p{Default_Ignorable_Code_Point}|\p{Zl}|\p{Zp}/u.test(value)) return 'HIDDEN_TEXT';
  return PRIVATE.find(([, pattern]) => pattern.test(value))?.[0] ?? null;
}
// Turns line breaks, tabs and repeated spaces from a text box into single spaces.
export const tidy = value => String(value).replace(/\s+/gu, ' ').trim();
