# LiftHarrier

**Better experiments start with better hypotheses.**

LiftHarrier is an experiment ideation and review tool for CRO, personalization and product teams. It turns a structured brief into testable proposals with a control, variant, rationale, measurement plan and guardrails.

Part of **Harrier CX** — independent tools for digital experience teams.

## Current state

The original browser-console prototype (`ab-test-scanner.js`, formerly LiftLab.Ideate) collects page information and includes a direct GPT-4o API call. It remains in the repository as a prototype, not a secure or recommended workflow. **Do not inject it into real pages, enter API keys or transmit client information.**

The newer [development preview](https://github.com/RamseyJLewis/liftharrier/pull/8) is deliberately separate:

- Draft hypotheses from an explicitly approved, synthetic experiment brief.
- Keep the proposed change, primary metric, prerequisites and guardrails together.
- Export review packets and evaluate ideas against a practitioner rubric offline.

The preview generates template-based drafts. A provider-neutral AI gateway is being tested with mocks; no real model calls or live webpage analysis are enabled. Hypotheses are proposals, not evidence of lift or predicted winners.

## Tech stack

- **Legacy prototype:** browser JavaScript, DOM inspection and a direct OpenAI API integration (not approved for use).
- **Development preview:** HTML, CSS, native JavaScript modules; TypeScript mock service and AI boundary.
- **Quality checks:** Node.js, TypeScript compiler, browser automation, axe-core and GitHub Actions in the development branch.

No paid AI, model credentials or deployed API is required by the synthetic preview.

## Explore locally

See the [development branch](https://github.com/RamseyJLewis/liftharrier/tree/claude/project-thread-wy5yr7-review-page) for the safe preview build, evaluation workflow and AI architecture. Practitioner distribution remains gated on review.

## License

MIT (existing license terms unchanged).

Built by [Ramsey Lewis](https://ramseyjlewis.com).
