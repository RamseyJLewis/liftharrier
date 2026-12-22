# IdeateHarrier

Part of **Harrier CX Systems** (working brand), formerly LiftLab.Ideate. Experimentation hypothesis drafting and review.

## Safe offline demo
Serve the repository locally (e.g. `python3 -m http.server 8000 --bind 127.0.0.1`) and open `http://127.0.0.1:8000/demo/`. Choose a synthetic experiment brief, generate three deterministic template hypotheses and export draft JSON. No webpage scanning, API key, model call, account or external network is required. These are ideas for review, not evidence of lift.

## Legacy prototype
The original `ab-test-scanner.js` is retained for history. It collects webpage/Adobe information and requests OpenAI directly in the browser. **Do not inject it into real/client pages, enter keys, or send captured data.** The secure replacement requires an allowlisted snapshot, preview/authorization, server-side credentials, bounded provider adapter and explicit review. No legacy functionality is represented as safe or production-ready.

- Tests: `node --test tests/smoke.test.mjs`
- [Build roadmap](ROADMAP.md) · [Design and development instructions](AGENTS.md)

Existing MIT licensing is unchanged.
