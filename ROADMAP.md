# LiftHarrier — build roadmap

## Product direction — December 25, 2026

Template-based hypotheses, measurement plans and review packets are intended to remain free without an account.

Deliver polished templates first while building the complete controlled AI path: a real provider adapter in a disabled-by-default configuration, versioned prompts, strict proposal/output validation, frozen evaluation and independent review; production identity, entitlement checks, persistence/reporting, durable atomic worst-case-cost reservations, per-account/global quotas, reconciliation, error isolation, timeout and emergency stop. Paid execution remains disabled pending explicit founder approval plus every provider, cost, quality and privacy gate.

Maintain separate public, invited-member and private founder access. Invited users never acquire administrator privileges. Use server-side identity, role, explicit entitlements, operation scope, ownership and fail-closed gating for future advanced requests; no disabling UI controls as a security mechanism. Founder use is also subject to all feature-specific approvals, configurable quotas and hard spending ceilings. No subscription, payment processing or pricing tiers. Only the allowlisted browser package can become public after exact-build review. Real provider execution, persistence, hosted authentication and spending require separate security review and approval.

## Current state
Legacy `ab-test-scanner.js` is a console-injected DOM analyzer and direct browser OpenAI requester. Preserve it for history, but do not use it with client/real pages or keys. The new `demo/` is an offline, deterministic prototype using synthetic/predefined selections and local JSON export. It is not AI-generated output or a secure webpage scanner.

## Next sprint
1. Inventory and test existing code with synthetic fixtures; define a bounded, allowlisted snapshot schema excluding URLs with query/hash, credentials, cookies, identifiers, input values, raw page/data-layer content, client data and arbitrary text by default. User sees a preview and explicitly approves each permitted field before any transmission. Do not run the legacy capture on real pages.
2. Build a TypeScript server-side idea generation adapter with server-only credentials, strict request/response schemas, bounded tokens/size/time, safe error codes, auth/rate limits, default-off paid provider, and a deterministic mock. Treat all captured input/model output as untrusted; handle prompt injection, escape output, no model-directed execution or tools. No remote scan feature; scope and privacy review precede any authorized capture.
3. Provide structured hypothesis cards (control/variant, measurable primary metric, effort, rationale, limitations); distinguish recommendation from evidence, never claim an experiment will win. Add a practitioner-reviewed scoring rubric, evaluation corpus and quality checks (utility, valid metric grounding, unsupported claims, duplicates).
4. Export local JSON/CSV or ticket drafts only; no real account integrations until separately authorized. Add a consent-aware browser extension architecture only after reviewing permissions, supported runtimes and no-exfiltration tests.
5. Implement Harrier CX UI, loading/error/empty states, keyboard accessibility, desktop/mobile evidence; offline demo must remain usable with no key or network.

## Acceptance
- Unit tests for snapshot allowlist, schema, redaction, budgets, injection, malformed provider output and mock adapter. Browser tests with synthetic pages, no external requests, secret exposure or raw data in logs. Paid calls and deployment need explicit approval.
- First draft: two Node test cases covering 27 fixture briefs and invalid options passed; real-browser launch blocked by missing Chromium binary. No model call, vendor contact or production validation performed.

## Sprint 2 progress (2026-12-22)
- [x] Static legacy inventory only; historical scripts include browser DOM inspection, local-storage interactions, direct provider requests and HTML insertion. No legacy script ran, and no real page, input value, cookie, identifier or key was captured.
- [x] Version 1 three-enum synthetic request envelope, exact preview and explicit approval; browser rejects arbitrary input and invalidates approval on edit.
- [x] Version 2 structured deterministic drafts and bounded output shape; test 27 brief combinations, duplicate candidates, unsupported metrics, obvious guarantee/markup/URL rejection and accessor rejection. Shape validation does not prove semantic correctness or prevent every unsupported claim in future model output.
- [x] Mock-only TypeScript service scaffold, trusted authentication callback (not implemented authentication), bounded streamed bytes, per-principal/global fixed-window quotas, concurrency and cooperative timeout, sanitized errors. No listener, vendor or credentials.
- [x] Local Node 24 suite: 13 passed, 0 failed; preview packaging verifies exact frontend allowlist and checksums.
- [ ] Production authentication, persistent/distributed quotas, host request size/time caps, non-cooperative execution isolation, provider policy/spend limits, evaluation rubric and practitioner validation, browser accessibility evidence. Capture and paid services remain disabled.

## Release checks — sprint 3
- [x] Local Markdown practitioner packet export with a versioned six-item human review checklist per idea (18 unchecked criteria per packet). Test all 27 brief combinations; review status remains pending and no automated quality score or claim of lift is emitted.
- [x] Fifteen local Node tests pass, including all previous mock boundary cases.
- [x] Real-browser synthetic CI gate checks actual approval keyboard flow, generation, JSON/Markdown downloads, edit and revoke invalidation and mobile layout. Screenshots are review evidence only.
- [ ] Review real-browser results and screenshots; have practitioners score an approved evaluation corpus for usefulness/feasibility and validate accuracy. Production auth, quotas, provider safety and spending controls remain open. No paid AI or capture.

## Sprint 4 — actionable measurement contract
- Add an unverified, deterministic experiment measurement plan to the approved local brief. Unique participant-level numerators, assigned-arm denominator, unspecified attribution window, guardrails, instrumentation QA, page-specific checks and decision planning. No invented events, measured lift, thresholds or observed data.
- Local JSON schema v3 and Markdown review packet include the plan; the separate server mock remains v2 and is not deployed. Draft validation rejects altered/claimed-verified contracts and accessors. Approval/revoke/edit invalidates plan and exports together.
- 17 local Node tests pass including all 27 synthetic briefs. Browser CI checks review packet, accordion, edit/revoke and mobile layout. Actual measurement/AI/provider and practitioner validation remain open. No paid model calls or capture.

## Sprint 5 — Harrier CX precision design language
- Owner-approved graphite/glacier identity, shared wing emblem, independent product accent and legible bright actions. Stats reports use light reading surfaces. No runtime imports, dependencies, telemetry, changes to statistical/rule/model logic, or vendor integrations.
- Re-run unit, preview packaging and loopback browser checks; review screenshots and print where applicable. Existing private hosted versions remain unchanged until explicitly updated after review.


## Sprint 6 — schema alignment and evaluation readiness
Mock-only service now returns draft v3 with a trusted unverified measurement contract, retaining the distinct server-mock mode. Tests cover parity for all 27 briefs, rejected mock override and sanitized clock failure. Added 81-row unscored human evaluation corpus, [rubric and production gates](docs/PRODUCT-EVALUATION.md). Local suite: 21 passed; actual human review, production auth/quota/provider isolation/cost control and browser assistive validation remain open. No server deployed, remote capture or paid call.

## Sprint 7: proposal boundary, evidence attribution and prioritization
- [x] Independent review of PR #2 at `c8f487b`. The shape-only validator accepted 16 of 16 hostile or contradictory probes, and the 81 corpus rows held only 9 distinct ideas.
- [x] Narrow proposal contract. Hypothesis sentence, metrics, measurement, evidence status, order and next step are assembled by trusted code. Brief schema v2, draft schema v4, measurement schema v2.
- [x] 33 templates tagged by page type and goal, replacing 9. Form templates appear only for lead goals.
- [x] Self-reported evidence level changes the recommended next step. Order is by estimated effort and states that impact is unknown.
- [x] An `offline-template` draft must match the template text exactly, so text written elsewhere cannot be exported as template text.
- [ ] Independent review, practitioner scoring, assistive-technology testing. No provider, capture, deployment or cost in this sprint.

## Sprint 8: scorable evaluation
- [x] One rubric with 0, 1 and 2 anchors for the packet and the worksheet.
- [x] CSV worksheets for spreadsheets, hidden flawed controls, template-level split and counts, sheet validation, agreement and fixed decision rules. No overall score.
- [ ] Two practitioners score the core set. Set kappa thresholds before that review starts.

## Sprint 9: provider-independent AI layer (mock only)
- [x] Provider contract, fixed prompt, sliding-window quota, reserve-then-settle budget, emergency stop, one attempt and strict output checks. See [AI architecture](docs/AI-ARCHITECTURE.md).
- [x] Paid providers are rejected in code. Tests scan server files for network calls, secrets and vendor names.
- [x] Type checking in CI.
- [ ] Real authentication, shared quota and ledger, provider choice, budget and evaluation. All need separate approval.

## Sprint 10: optional agent skill design
- [x] Buildable skill package with a local checker that reuses the app rules. See [agent skill](docs/AGENT-SKILL.md).
- [ ] Test in each agent, state what users may do with it, and decide between free and paid distribution. Nothing is installed or published.

## Sprint 11: automatic accessibility checks
- [x] The browser check runs axe-core on the start and results states at desktop, 390 px and 320 px. Any violation or unresolved item fails CI.
- [ ] Test with real screen readers. Automatic checks find only some problems.

## Sprint 12: offline review page
- [x] One HTML file for scoring ideas, with score definitions beside each choice, progress files and the same CSV output. Browser and accessibility checks in CI.
- [x] Review fixes: opening a file cannot lose answers, notes cannot run as spreadsheet formulas, headers are compared field by field, and paired reviewers get opposite orders.
- [ ] Two practitioners complete the core set.

## Sprint 13: page elements
- [x] The author says which relevant elements exist. Ideas that need a missing element are left out, confirmed elements favor ideas, and fewer than three ideas can be returned. Brief schema v3 and draft schema v5.
- [x] With nothing stated, the ideas and the evaluation worksheet are the same as before.
- [ ] Any page capture still needs its own privacy and security review.

## Sprint 14: durable limits
- [x] Quota, budget and automatic stop survive a restart and are shared by processes on one machine. Tests cover four competing processes, a killed process, a locked file and a stop after restart.
- [x] Review fixes: costs that arrive after a month ends are kept, unsafe files are refused, clock jumps stop calls, and a stop from one process prevents new calls in all of them.
- [ ] A store shared by several machines, chosen with the hosting design. Provider-side limits and all other provider gates remain open.

## Sprint 15: Harrier CX wording
- [x] README, demo and scoring page use the wording from draft PR #11. The README lists the technology that the branch really uses. Colors and marks already match Harrier CX design tokens 0.3.1.

## Sprint 16: reasons that can fail
- [x] All 33 templates and 6 controls name a sign that would support the reason, with a direction. The same rule applies to model and agent proposals.
- [x] Review fixes: signs that only tracked the change, repeated the main outcome or left out participants were replaced. Every sign is marked as proposed and unverified.
- [x] Set 2 is frozen, with its hidden labels and scoring rules, before any score exists. Set 1 was withdrawn unseen.
- [x] The release check needs a finished review and every template accepted.
- [ ] A practitioner who will not score the set judges the 33 signs. Any change becomes frozen set 3.

## Sprint 17: private beta preparation
- [x] Main journeys of the preview and the scoring page run in Firefox and Safari in CI.
- [x] [Readiness page with a moderator checklist](docs/PRIVATE-BETA.md) and separate [tester tasks](docs/BETA-TESTER-TASKS.md), checked against the code.
- [ ] The open gates on that page. They need people and Ramsey's decisions.

## Sprint 18: context in the brief
Follows Ramsey's feedback that the drafts were acceptable but only moderately useful, and that more specific input should help. That was a usability finding, not a practitioner score.
- [x] Five optional questions with fixed answers, no free text. Answers choose and order the templates, and respect what the team can change. Brief schema v5 and draft schema v8.
- [x] An invented example for each template and kind of offer, ways to check that the problem exists, and planning notes. Every example is labeled as invented.
- [x] Without answers, the ideas and frozen scoring set 2 are unchanged.
- [x] Corrections after the first source review: a listed level of change for every template, what to watch per goal, unchecked limits on outside text, and policy examples that keep required information in both versions.
- [ ] Independent review of the corrections, then Ramsey's opinion on whether drafts are more useful.
- [ ] Practitioner scoring of the context layer. Set 2 does not cover it.

## Sprint 19: from ideas to tickets
Follows the shared goal of a complete MVP journey. The page is separate and unreleased, and the public package is unchanged. What is still open is in the [MVP checklist](docs/MVP-CHECKLIST.md).
- [x] Several problems on one page, each with its own evidence, and short facts in the person's own words.
- [x] Ideas for all marked problems, in an order with visible reasons.
- [x] A backlog with own wording, saved to a file and opened again. Tickets as Markdown and JSON.
- [x] A prompt for the person's own AI chat, and an import that checks the answer. One set of rules shared with the mock gateway.
- [x] Mock choice of provider and model, and a [proposed design for own API keys](docs/BYOM-DESIGN.md).
- [ ] Independent review, a try with real chats, Ramsey's walkthrough and practitioners' judgment.

## Sprint 20: start from the target page
Part of the same unreleased workspace.
- [x] Fields for the page's own words, used in ideas, tickets and the AI chat prompt.
- [x] A yes or no for what each idea assumes about the page.
- [x] [Extension design](docs/EXTENSION-DESIGN.md), revised: only words that a person selects. Proposed, with no product code.
- [ ] Independent review of both, and Ramsey's choice of how LiftHarrier sits next to the page.
- [ ] A prototype on made-up pages, if the review and the choice call for one.
