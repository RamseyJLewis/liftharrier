# IdeateHarrier — build roadmap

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
