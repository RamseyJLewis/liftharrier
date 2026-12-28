// Draws which kind of evidence the person says they have. LiftHarrier never sees that evidence, so the drawing says
// what was chosen in the brief and nothing about its quality.
export const evidenceMarks = Object.freeze([['none', 'None yet'], ['qualitative', 'Interviews'], ['analytics', 'Analytics'], ['prior-test', 'Past test']]);
export function scaleLayout(level, narrow = false) {
  const chosen = evidenceMarks.findIndex(([value]) => value === level);
  if (chosen < 0) throw Error('UNKNOWN_EVIDENCE');
  // The narrow drawing has larger text, so its outer labels start and end at the edges.
  const width = narrow ? 350 : 500, x = narrow ? [32, 129, 221, 316] : [60, 187, 313, 440];
  return { width, height: narrow ? 70 : 74, needle: x[chosen], marks: evidenceMarks.map(([value, label], i) => ({ x: x[i], label, chosen: value === level, text: narrow && i === 0 ? [2, 'start'] : narrow && i === 3 ? [348, 'end'] : [x[i], 'middle'] })) };
}
export const describeScale = level => 'Evidence you say you have: ' + scaleLayout(level).marks.find(mark => mark.chosen).label.toLowerCase() + '. LiftHarrier has not seen it.';
export function svgElt(tag, attributes, text) {
  const e = document.createElementNS('http://www.w3.org/2000/svg', tag);
  for (const [name, value] of Object.entries(attributes)) e.setAttribute(name, value);
  if (text) e.textContent = text;
  return e;
}
export function evidenceScale(level) {
  return [false, true].map(narrow => {
    const { width, height, needle, marks } = scaleLayout(level, narrow);
    const svg = svgElt('svg', { class: 'hx-scale ' + (narrow ? 'hx-narrow' : 'hx-wide'), viewBox: `0 0 ${width} ${height}`, role: 'img', 'aria-label': describeScale(level) });
    svg.append(svgElt('path', { class: 'needle', d: `M${needle - 8} 6h16l-8 15Z` }), svgElt('path', { class: 'rule', d: `M4 38H${width - 4}` + marks.map(mark => `M${mark.x} 26V38`).join('') }),
      ...marks.map(mark => svgElt('text', { x: mark.text[0], y: 60, 'text-anchor': mark.text[1], ...(mark.chosen ? { class: 'strong' } : {}) }, mark.label)));
    return svg;
  });
}
