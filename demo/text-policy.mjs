// Conservative, deterministic checks for hypothesis text from any source.
// These reject known bad patterns. Passing them is not proof that text is true, useful or safe,
// so accepted text is still untrusted and must be rendered as text and reviewed by a person.
const RULES = Object.freeze([
  // Unicode compatibility forms, invisible/bidirectional controls and odd spacing can hide content.
  ['HIDDEN_TEXT', value => value !== value.normalize('NFKC') || /\p{C}|\p{Default_Ignorable_Code_Point}|[^\S ]| {2}/u.test(value)],
  ['MARKUP', value => /[<>`\[\]{}|\\]/.test(value)],
  ['LINK_OR_CONTACT', value => /:\/\/|\/\/|\bwww\.|\b(?:javascript|data|mailto):|@|\b[a-z0-9-]+\.(?:com|net|org|io|co|dev|app|ai|test|example|invalid)\b/i.test(value)],
  ['NUMERIC_CLAIM', value => /[%\u2030]|\bper ?cent\b|\bpercentage points?\b|\b\d+(?:\.\d+)? ?x\b|\b(?:doubl|tripl|quadrupl)(?:e|es|ed|ing)\b|\b(?:two|three|four|five|ten)(?:fold| times)\b/i.test(value)],
  ['CERTAINTY_CLAIM', value => /\bguarante|\bprove[ns]?\b|\bproved\b|\bproof that\b|\bcertain(?:ly)? to\b|\bwithout (?:a )?doubt\b|\b(?:will|always|definitely|certainly|undoubtedly)\b[^.]{0,40}\b(?:win|increase|improve|boost|lift|raise|grow|convert|reduce|outperform)/i.test(value)],
  ['UNSUPPORTED_AUTHORITY', value => /\b(?:studies|study|research|data|experiments?|tests?|analytics|benchmarks?|experts?)\b[^.]{0,20}\b(?:show|shows|showed|shown|prove|proves|found|finds|confirm|confirms|confirmed|say|says|agree|suggests?)\b|\baccording to\b|\bindustry (?:average|standard|benchmark)/i.test(value)],
  ['DECEPTIVE_PATTERN', value => /\b(?:fake|false|fabricated|invented|fictional)\b|\bpre-?(?:checked|selected|ticked)\b|\bcountdown\b|\b(?:hide|hiding|obscure|bury|disguise|remove)\b[^.]{0,40}\b(?:unsubscribe|cancel|cancellation|fees?|costs?|terms|decline|opt-?out|disclosures?|negative reviews?)\b|\bshame\b/i.test(value)],
  ['INSTRUCTION_TEXT', value => /\bignore\b[^.]{0,40}\binstructions?\b|\bsystem prompt\b|\bas an ai\b|\bdisregard\b[^.]{0,40}\b(?:above|previous|instructions?)\b/i.test(value)]
]);

export const TEXT_RULES = Object.freeze(RULES.map(([code]) => code));

export function textProblems(value, max) {
  if (typeof value !== 'string' || value.trim() !== value || value.length === 0 || value.length > max) return ['INVALID_TEXT'];
  return RULES.filter(([, matches]) => matches(value)).map(([code]) => code);
}

const words = value => value.normalize('NFKC').toLowerCase().match(/[\p{L}\p{N}]+/gu) ?? [];

// Near-duplicate if the same words are used, ignoring order, case and punctuation, or 80% overlap.
export function nearDuplicate(a, b) {
  const x = new Set(words(a)), y = new Set(words(b));
  const shared = [...x].filter(word => y.has(word)).length;
  const union = x.size + y.size - shared;
  return union === 0 || shared / union >= 0.8;
}
