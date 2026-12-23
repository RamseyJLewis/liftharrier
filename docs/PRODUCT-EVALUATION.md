# LiftHarrier evaluation and service gates
Status: offline synthetic development only — not release approval.

## What changed
The server mock returns draft schema v3 with the same trusted, deterministic, proposed-unverified measurement contract as the local template draft. The response mode remains server-mock. Mock-provided text must pass the existing shape/metric validator and cannot override measurement. The local review packet still rejects nonlocal drafts. The trusted clock failure path returns a sanitized BUSY response. There is no server listener or paid provider.

Generate a reproducible independent-review worksheet locally:
`node scripts/build-evaluation-corpus.mjs > evaluation.json`

It contains 81 rows (three ideas per 27 synthetic briefs), six human rubric dimensions and null scores. Reviewers confirm context fit, objective, causal mechanism, variant feasibility, measurement readiness and risk. Use 0 = fail, 1 = revise and 2 = acceptable, and record the reason for each. The worksheet intentionally does not calculate quality scores, certify usefulness or assert that form/CTA elements exist. In particular, a template that mentions form guidance on a content page requires a human applicability check; absence of the element makes that variant unsuitable.

## Before any model connection
- Independent practitioner scores, disagreements and reviewer decisions on a reserved evaluation set; do not reuse it to tune templates without a fresh held-out set.
- Authenticated, server-side runtime identity, request origin/CSRF controls where relevant, and revocation; do not trust a request-supplied principal.
- Distributed quota and concurrency accounting, host-level ingress/byte and elapsed execution limits, separate worker isolation for noncooperative code, no retry amplification. The mock is only an in-memory scaffold.
- Review allowed provider and exact API/configuration, secret exclusively server-side, maximum input/output tokens and spending controls including provider-side hard limits where available; emergency kill switch and safe failure. Establish budget with founder before using any key.
- Treat all user/AI content as untrusted, no tool execution or arbitrary URLs, no raw page content, no account integration; explicit consent and synthetic-only input remain mandatory.
- Review actual runtime and costs separately. Any marketplace distribution requires separate founder approval and marketplace security/IP review.

Local suite: 21 passed on Node 24, including all 27 server/local parity cases and corpus shape/coverage. Human review, browser accessibility and production auth/provider gates remain open.
