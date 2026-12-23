// One rubric for the review packet and the evaluation worksheet.
// Anchors describe what a reviewer must see for each score, so two people can score the same way.
export const RUBRIC_VERSION = 'harrier-ideate-review/4';
export const RUBRIC = Object.freeze([
  {
    key: 'contextFit', question: 'Does the change fit this page type and the element it needs?',
    anchors: ['The change makes no sense on this page type.', 'It could fit, but the needed element or page state is unclear.', 'It fits the page type and names an element a person can check.']
  },
  {
    key: 'goalFit', question: 'Could the change plausibly affect the primary metric?',
    anchors: ['No reasonable path from the change to the metric.', 'The path is indirect or depends on an unstated step.', 'The path from the change to the metric is direct and stated.']
  },
  {
    key: 'mechanism', question: 'Is the reason specific enough to be wrong?',
    anchors: ['The reason is circular, or claims a result as fact.', 'A reason is given, but the named sign to check would not count against it, or only follows from the change itself.', 'The reason is specific, and the named sign could fail to support it.']
  },
  {
    key: 'feasibility', question: 'Is it one isolated change that a team could build?',
    anchors: ['Several changes at once, or not buildable as described.', 'Buildable, but the control and variant need a clearer boundary.', 'One distinct change with a clear control.']
  },
  {
    key: 'measurement', question: 'Would the measurement plan give a usable answer for this change?',
    anchors: ['The change cannot affect or be linked to the measured event.', 'Usable only after changing the event, population or window.', 'Usable once the listed checks and planning values are filled in.']
  },
  {
    key: 'risk', question: 'Are likely harms covered by the guardrail and prerequisite?',
    anchors: ['The change is deceptive or harmful, or an obvious harm is missing.', 'A likely harm is only partly covered.', 'The main likely harm is named and can be monitored.']
  }
].map(x => Object.freeze({ ...x, anchors: Object.freeze(x.anchors) })));
