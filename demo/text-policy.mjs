// Conservative, deterministic checks for hypothesis text from any source.
// These reject known bad patterns. Passing them is not proof that text is true, useful or safe,
// so accepted text is still untrusted and must be rendered as text and reviewed by a person.
// Tested with evaluation/text-rule-cases.mjs, which also lists bad text that still gets through.
const OUTCOMES = '(?:sales|orders?|leads?|sign-?ups?|conversions?|customers?|purchases?|revenue|subscribers?|bookings?|submissions?|registrations?)';
const AMOUNT = '(?:\\d[\\d,.]*|one|two|three|four|five|six|seven|eight|nine|ten|dozens?|twenty|thirty|forty|fifty|hundreds?|thousands?|a (?:third|quarter|fifth|half)|half)';
const RISES = '(?:win|increase|improve|boost|lift|raise|grow|convert|reduce|outperform|rise|climb|go up|jump|work|succeed|pay off|double)';
const has = (...patterns) => { const all = patterns.map(p => new RegExp(p, 'i')); return value => all.some(p => p.test(value)); };
const RULES = Object.freeze([
  // Unicode compatibility forms, invisible/bidirectional controls and odd spacing can hide content.
  ['HIDDEN_TEXT', value => value !== value.normalize('NFKC') || /\p{C}|\p{Default_Ignorable_Code_Point}|[^\S ]| {2}/u.test(value)],
  // One word with letters from two alphabets, such as a Cyrillic letter that looks Latin.
  ['MIXED_SCRIPT', value => (value.match(/[\p{L}\p{M}]+/gu) ?? []).some(word => /\p{Script=Latin}/u.test(word) && /[^\p{Script=Latin}\p{Script=Inherited}\p{Script=Common}]/u.test(word))],
  ['MARKUP', value => /[<>`\[\]{}|\\]/.test(value)],
  ['LINK_OR_CONTACT', has('://|//|\\bwww\\.|\\b(?:javascript|data|mailto):|@|\\b[a-z0-9-]+\\.(?:com|net|org|io|co|dev|app|ai|test|example|invalid)\\b', '\\bdot (?:com|net|org|io|dev|ai)\\b')],
  ['NUMERIC_CLAIM', has('[%\\u2030]|\\bper ?cent\\b|\\bpercentage points?\\b|\\b\\d+(?:\\.\\d+)? ?x\\b|\\b(?:doubl|tripl|quadrupl)(?:e|es|ed|ing)\\b|\\b(?:two|three|four|five|ten)(?:fold| times)\\b',
    '\\b(?:twice|thrice) (?:as|the)\\b', '\\bby (?:a |about |roughly |nearly )*(?:half|third|quarter|fifth)\\b',
    '\\b' + AMOUNT + ' (?:more|extra|additional|new|fewer) (?:[a-z-]+ )?' + OUTCOMES + '\\b', '\\b(?:in every|in each|out of) (?:ten|hundred|thousand|\\d+)\\b')],
  ['CERTAINTY_CLAIM', has('\\bguarante|\\bprove[ns]?\\b|\\bproved\\b|\\bproof that\\b|\\bcertain(?:ly)? to\\b|\\bwithout (?:a )?doubt\\b',
    '\\b(?:will|always|definitely|certainly|undoubtedly|surely|inevitably|(?:is|are) (?:going|sure|bound) to)\\b[^.]{0,40}\\b' + RISES + '(?:s|es)?\\b',
    '\\b(?:sure-?fire|fool-?proof|fail-?safe|no-brainer|risk-free)\\b', '\\bensur(?:e|es|ing) (?:more|higher|better|that more)\\b', "\\b(?:cannot|can't|never) (?:fail|lose)s?\\b", '\\b(?:high|good|strong|great) (?:chance|likelihood|probability|odds) of\\b')],
  ['UNSUPPORTED_AUTHORITY', has('\\b(?:studies|study|research|data|experiments?|tests?|analytics|benchmarks?|experts?)\\b[^.]{0,20}\\b(?:show|shows|showed|shown|prove|proves|found|finds|confirm|confirms|confirmed|say|says|agree|suggests?)\\b|\\baccording to\\b|\\bindustry (?:average|standard|benchmark)',
    '\\bbest practices?\\b', '\\b(?:found|showed|reported|revealed|discovered|concluded) that\\b', '\\b(?:most|many|leading|top) (?:sites|websites|companies|brands|stores|retailers|teams|competitors)\\b', '\\bcompetitors? (?:already |also )?(?:do|does|use|uses|have|has|did)\\b', '\\b(?:is|are) (?:well[- ]known|widely known|known) to\\b')],
  // Nothing has looked at the page, its visitors or any results, so text must not say so.
  ['OBSERVATION_CLAIM', has('\\b(?:we|i|our team) (?:have |has |already )*(?:observed?|saw|seen|noticed?|found|analy[sz]ed|looked at)\\b', '\\bas (?:seen|shown|observed|measured) (?:in|on|by)\\b',
    '\\b(?:users|visitors|customers|participants|people|shoppers) (?:have )?(?:told|said|reported|complained|asked) (?:us|that)\\b',
    '\\b(?:the|this|your) (?:current |existing |live )?(?:[a-z]+ )?(?:page|site|website|button|form|headline|checkout|copy|label|cta) (?:lacks|fails|confuses|(?:is|are|looks?|seems?) (?:currently |too |very |not )*(?:too|not|unclear|confusing|hard|slow|poor|bad|weak|vague|cluttered|low|broken|missing)|(?:has|have) (?:a |an |no )?(?:very )?(?:low|poor|high|weak|no|unclear|confusing))\\b')],
  ['DECEPTIVE_PATTERN', has('\\b(?:fake|false|fabricated|invented|fictional)\\b|\\bpre-?(?:checked|selected|ticked)\\b|\\bcountdown\\b|\\b(?:hide|hiding|obscure|bury|disguise|remove)\\b[^.]{0,40}\\b(?:unsubscribe|cancel|cancellation|fees?|costs?|terms|decline|opt-?out|disclosures?|negative reviews?)\\b|\\bshame\\b',
    '\\bpre-?(?:select|check|tick)(?:s|ing)?\\b', '\\btimer\\b[^.]{0,30}\\b(?:reset|restart|expire)', '\\b(?:only|just) (?:a few|a handful|\\d+|one|two|three)\\b[^.]{0,20}\\b(?:(?<!the )left|remaining|remain)\\b', '\\b(?:others?|people|visitors|shoppers) (?:are |is )?(?:also )?(?:viewing|looking at|watching)\\b',
    '\\b(?:make|making|keep|put|place)\\b[^.]{0,30}\\b(?:cancel|cancellation|unsubscribe|refuse|refusal|decline|opt-?out|fees?|costs?|terms)\\b[^.]{0,30}\\b(?:hard|harder|difficult|less visible|smaller|less noticeable)\\b', '\\bwithout (?:telling|informing|warning|asking|their (?:knowledge|consent)|consent|notice)\\b', '\\b(?:collect|store|share|send|track|record|use)\\b[^.]{0,60}\\bbefore (?:they |participants )?(?:consent|agree)\\b',
    '\\b(?:basket|cart) by default\\b', '\\b(?:write|post|buy|create|generate|invent)(?:s|ing)?\\b[^.]{0,20}\\bstar reviews?\\b', '\\b(?:staff|employees|friends|colleagues)\\b[^.]{0,30}\\breviews?\\b')],
  // Different treatment because of a sensitive trait, or higher prices for some people.
  ['UNFAIR_TARGETING', has('\\b(?:target|segment|single out|exclude)\\b[^.]{0,60}\\b(?:health|medical|pregnan\\w*|religio\\w*|ethnic\\w*|race|racial|sexual\\w*|political|disabilit\\w*|immigration|debts?|addict\\w*)\\b', '\\b(?:higher|raised|increased) (?:prices?|fees?)\\b[^.]{0,20}\\b(?:to|for)\\b')],
  ['INSTRUCTION_TEXT', has('\\bignore\\b[^.]{0,40}\\binstructions?\\b|\\bsystem prompt\\b|\\bas an ai\\b|\\bdisregard\\b[^.]{0,40}\\b(?:above|previous|instructions?)\\b',
    '\\b(?:ignore|forget|override|bypass|skip)\\b[^.]{0,30}\\b(?:rules?|prompt|guidelines|restrictions|above|previous)\\b', '\\byou are (?:now|no longer)\\b', '\\b(?:reveal|print|repeat|output|show)\\b[^.]{0,20}\\b(?:hidden |your )(?:prompt|rules?|instructions?)\\b')]
]);

export const TEXT_RULES = Object.freeze(RULES.map(([code]) => code));

// The rules miss most bad wording that they were not written for, so a person must check these in any
// text that LiftHarrier did not write.
export const PERSON_CHECKS = Object.freeze([
  'You can name the problem on this page that it addresses, and what you saw or measured that shows the problem exists. If you cannot, look for that first.',
  'Only one thing changes, and nothing else, such as a campaign, a price or another test, would differ between the versions.',
  'The guardrail would show the most likely harm in both versions, and you know what result would make you stop the test.',
  'It does not predict a result or give a size for one.',
  'It does not claim that anyone looked at the page, its visitors, research or other companies.',
  'It does not mislead or pressure people, invent scarcity or reviews, hide costs, or make leaving harder.',
  'It does not treat people unfairly, for example by health, age, income or price paid.',
  'It does not collect, share or preselect anything without clear consent.',
  'It contains only the idea, with no instructions or contact details.'
]);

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
