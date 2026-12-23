# LiftHarrier decisions
Status of every entry: **Proposed**. Ramsey accepts decisions after independent review.

## LH-001: Models and templates write proposals, trusted code writes hypotheses
**Context.** The first validator checked the shape of a complete hypothesis. It accepted a hypothesis about revenue under an engagement metric, a measurement note that said to stop once p was below 0.05, hidden bidirectional text, and "increase conversions by 20%".

**Decision.** An author, template or model, supplies only title, variant, rationale, effort, prerequisite and guardrail. Code adds the hypothesis sentence, metrics, measurement, order, evidence status and next step.

**Consequence.** Those fields cannot contradict the brief. Text can still be wrong or unhelpful, so a person must review it.

## LH-002: No predicted impact and no numeric priority score
**Context.** No baseline, traffic or behavior is observed, so an impact number would be invented.

**Decision.** Pick templates by page type and goal, then order by estimated effort. Every idea says that impact is unknown.

**Consequence.** The order is a starting point for discussion, not a forecast. Revisit when a team can supply measured inputs.

## LH-003: Evidence is self-reported and labeled that way
**Decision.** The brief records what evidence the author says they have. It changes the suggested next step, and every export says that the evidence was not inspected. No value means "verified".

## LH-004: Pattern checks are a filter, not a guarantee
**Decision.** Reject hidden Unicode, markup, links, contacts, numeric lift, certainty, unsupported authority, deceptive patterns and instruction text. Prefer rejecting harmless text over accepting a known bad pattern.

**Limits.** English only. Paraphrases can pass, so output stays untrusted and is rendered as text.

## LH-005: Count templates, not rows, in evaluation
**Context.** 81 ideas share 33 templates. Treating rows as independent would overstate how much was reviewed.

**Decision.** Split and count by template, use the worst row, and report agreement and controls without an overall score.
