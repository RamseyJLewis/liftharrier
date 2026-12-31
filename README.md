# LiftHarrier

**Better experiments start with better hypotheses.**

LiftHarrier is an experiment ideation and review tool for CRO, personalization and product teams. It turns a structured brief into testable proposals with a control, variant, rationale, measurement plan and guardrails.

Part of **Harrier CX** — independent tools for digital experience teams.

## Current state

This is a development preview. It writes **template-based drafts** from a short synthetic brief. No page is read and no AI model is called. Hypotheses are proposals, not evidence of lift or predicted winners.

| Part | Status |
|---|---|
| Hypothesis drafts, JSON export and Markdown review packet | Works locally in the browser |
| Offline scoring page for experiment practitioners | Works locally. Nobody has scored the ideas yet |
| AI gateway with budgets, limits and an emergency stop | Tested with mocks. Paid providers are rejected in code |
| Skill for coding agents | Draft. Not installed or published |
| Sign-in, hosting and live page analysis | Not built |

### Legacy prototype
The original browser-console scripts (`ab-test-scanner*`, formerly LiftLab.Ideate) collect page information and call OpenAI directly. They remain for history only. **Do not inject them into real pages, enter API keys or transmit client information.** The preview does not use them.

## Free-first access and Founder Mode

Template-based hypotheses, measurement plans and review packets are intended to remain free without an account.

Continue full AI development: provider adapters, prompt architecture, structured outputs, adversarial and practitioner evaluation, persistent authenticated work, atomic configurable usage and spend budgets, cost monitoring, and emergency stop. Only enabled, security-approved advanced capabilities may be used by invited accounts and Ramsey's separate private Founder Mode; invitees never administer the service. No paid provider is enabled.

[Request Founder Access](https://ramseyjlewis.com/contact/) to contact Ramsey directly about advanced access. Requests are not sign-up, payment or administrative privileges. Existing preview access and release gates stay unchanged; no paid service, public access change or production deployment is authorized.

## Tech stack

- **App:** HTML, CSS and native JavaScript modules. No framework and no runtime packages.
- **Server scaffold, not deployed:** TypeScript run directly by Node.js, with a mock service, a provider-neutral AI gateway and optional limits in Node's built-in SQLite.
- **Quality checks:** Node.js test runner, TypeScript compiler, Chrome, Firefox and Safari through WebDriver, axe-core and GitHub Actions.
- **Legacy prototype:** browser JavaScript, DOM inspection and a direct OpenAI API integration. Not approved for use.

## Run it locally

Use Node.js 24 (22.18 or later also works). The preview needs no account, key or network connection.

```sh
node scripts/build-preview.mjs
python3 -m http.server 8000 --bind 127.0.0.1 --directory dist-preview
```

Open `http://127.0.0.1:8000/`. Serve only `dist-preview`, never the repository root, because the root holds the legacy scripts.

Choose a brief, preview exactly what it contains, approve it, then generate up to three drafts. Any change to the brief clears the approval and the drafts.

### Checks

```sh
npm ci --ignore-scripts   # locked development tools only
npm test
npm run typecheck
npm run test:browser      # needs Chrome and a matching ChromeDriver
```

## How a hypothesis is built

A template, or later a model, writes only a **proposal**: title, variant, rationale, a sign that would support the rationale, effort, prerequisite and guardrail. Trusted code adds the hypothesis sentence, metrics, order, evidence status and next step, so proposal text cannot change them.

- **Order** reflects fit with your optional answers, then estimated effort. It never reflects predicted impact.
- **Your situation** is five optional questions with fixed answers: what the page offers, where the problem shows, main device, how people arrive, and what your team can change. Answers change which ideas are picked and leave out ideas beyond your team's reach. They also add an invented example, ways to check that the problem exists, and planning notes. They do not change template wording, metrics or evidence status. Without answers, the ideas are the same as before.
- **Text from a model or an agent** is not checked against your problem or what your team can change. Each such idea says so, and a person must decide.
- **Evidence you already have** and **what is on the page** are your own statements. LiftHarrier does not check them. Ideas that need something you mark as missing are left out.
- **Measurement plans** are proposed and unverified. Define events, attribution window, assigned population, guardrails and decisions before launch.
- **Check the reason** names something to compare in both arms, and where it should move. Each one is a proposal that needs an event or a survey you may not have. A move in that direction fits the reason but does not prove it, and no clear move does not disprove it.
- **Text checks** reject known bad patterns and miss most others: 28 of 30 new bad examples got through. They do not prove that text is true, fair or useful, so a person must check it. They also reject some harmless text, such as an idea to remove a countdown timer.

Drafts use the schema `harrier-ideate-draft/8`.

## Limitations

- No practitioner has scored the ideas, so their quality is unproven. The matching rules, checks and invented examples in `demo/context.mjs` are also unreviewed, and frozen scoring set 2 does not cover them.
- The mock service is a request boundary, not a running server. It has no real sign-in.
- Approval in the preview is a local step, not a production consent system.
- Automatic accessibility checks pass, but nobody has tested with a screen reader. Browser checks run in Chrome, with shorter ones in Firefox and Safari.
- The scoring page is held back from reviewers until its own review is complete.

## Documentation

- [Roadmap](ROADMAP.md) and [decisions](docs/DECISIONS.md)
- [Private beta readiness](docs/PRIVATE-BETA.md): open gates and a moderator checklist, with separate [tester tasks](docs/BETA-TESTER-TASKS.md), a [founder session](docs/FOUNDER-SESSION.md) and a [practitioner handoff](docs/PRACTITIONER-HANDOFF.md)
- [Product evaluation](docs/PRODUCT-EVALUATION.md): scoring page, rubric and release criterion
- [AI architecture](docs/AI-ARCHITECTURE.md): gateway, cost controls and what a provider would need
- [MVP checklist](docs/MVP-CHECKLIST.md): what works, including the unreleased workspace, and what is open
- [Bring your own model](docs/BYOM-DESIGN.md): use your own AI chat, and a proposed design for API keys
- [Agent skill](docs/AGENT-SKILL.md): optional package, with Agensi as a possible channel after the MVP
- [Design and contribution rules](AGENTS.md) and [deployment boundaries](DEPLOYMENT.md)

## License

All rights reserved for the version from December 2026 onward. The original scripts were published with a README that says MIT, and keep those terms.

This takes back no permission given earlier, including for copies of drafts that named MIT. GitHub's terms let its users view and fork this public repository. Third-party packages keep their own licenses.

Built by [Ramsey Lewis](https://ramseyjlewis.com).
