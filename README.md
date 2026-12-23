# LiftHarrier

![Product mark](demo/product-mark.png)

Part of **Harrier CX Systems** (working brand), formerly LiftLab.Ideate. Experimentation hypothesis drafting and review.

## Safe offline demo
Build the allowlisted preview with `node scripts/build-preview.mjs`; serve only its output (e.g. `python3 -m http.server 8000 --bind 127.0.0.1 --directory dist-preview`) and open `http://127.0.0.1:8000/`. Choose a synthetic experiment brief, generate three deterministic template hypotheses and export draft JSON. No webpage scanning, API key, model call, account or external network is required. These are ideas for review, not evidence of lift.

## Legacy prototype
The original `ab-test-scanner.js` is retained for history. It collects webpage/Adobe information and requests OpenAI directly in the browser. **Do not inject it into real/client pages, enter keys, or send captured data.** The secure replacement requires an allowlisted snapshot, preview/authorization, server-side credentials, bounded provider adapter and explicit review. No legacy functionality is represented as safe or production-ready.

- Tests: `node --test tests/*.test.mjs` · Type check: `npm ci --ignore-scripts && npm run typecheck`
- [Build roadmap](ROADMAP.md) · [Design and development instructions](AGENTS.md)

Existing MIT licensing is unchanged.

## Sprint 2: approved input and mock service

The demo now previews the exact synthetic brief, including which page elements the author says exist, and requires explicit approval before producing structured hypotheses. Changing selections clears approval and previous results. Export is local JSON (schema `harrier-ideate-draft/5`), with separate control/variant, primary/secondary metrics, measurement plan, rationale, effort and evidence limitations.

The server-only `server/ideate-service.ts` is a framework-independent **mock** Request-to-Response boundary, not an HTTP listener or deployed API. It validates a versioned request, checks a caller-supplied trusted authentication function, bounds streamed input, rejects malformed output, applies in-memory per-principal/global sliding-window quotas, a concurrency cap and a cooperative deadline, and emits fixed error codes without logging input or output. A timed-out non-cooperative mock holds its slot until settled. The demo never contacts this service; no provider SDK, network calls, secret, credentials, or paid AI are present.

Run all tests: `node --test tests/*.test.mjs` (Node 24). Package the browser-only synthetic preview with `node scripts/build-preview.mjs` into a fresh `dist-preview`; serve only that output for any approved preview, not the repository root containing legacy scripts. The mock adapter is excluded from the frontend artifact.

Remaining gates: independently review the statistical/practitioner rubric and template quality, real-browser keyboard/mobile tests, production identity and cross-instance quotas, ingress limits and isolated non-cooperative execution, provider allowlist and token/spend controls, and separately approved capture/privacy design. Explicit approval in this local flow is not a production consent or authorization system.

The demo can also export an unreviewed Markdown experiment packet with three hypothesis drafts, measurement details and a six-question practitioner checklist for each. It does not score utility or guarantee outcomes. With Chrome and matching ChromeDriver available, run `npm ci --ignore-scripts` and then `node scripts/browser-check.mjs`, which also runs axe-core accessibility checks; the CI browser job uses only the temporary allowlisted preview on loopback and retains synthetic screenshots separately.

### Measurement planning
Local approved drafts (schema `harrier-ideate-draft/5`) now include a proposed, unverified participant-level measurement contract; the separate, undeployed mock returns the same schema with mode `server-mock`. Define the event and attribution window, assigned-arm population, guardrails, and decisions before launch. The Markdown review packet includes the same draft contract and unchecked human review criteria. For the offline evaluation worksheets, see [product evaluation](docs/PRODUCT-EVALUATION.md). No verified event names or measured results are supplied.

### How a hypothesis is built
A template, or later a model, may write only a **proposal**: title, variant, rationale, effort, prerequisite and guardrail. Trusted code then adds the hypothesis sentence, metrics, order, evidence status and next step, so proposal text cannot change them. Order reflects estimated effort only, never predicted impact. "Evidence you already have" is self-reported and never inspected. Text checks reject known bad patterns but do not prove that text is true or useful. See [decisions](docs/DECISIONS.md).

### AI layer
`server/ai/` holds a provider-neutral gateway with budgets, an emergency stop and output checks. It runs only mock providers and rejects paid ones. See [AI architecture](docs/AI-ARCHITECTURE.md).

### Optional agent skill
`node scripts/build-skill.mjs <new-folder>` packages a skill for coding agents. It is a draft and is not published. See [agent skill](docs/AGENT-SKILL.md).
