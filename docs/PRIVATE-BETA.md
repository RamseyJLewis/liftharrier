# LiftHarrier private beta readiness

Date: 2026-12-24. Status: **not ready to invite testers.** The page is close. What is left needs people and decisions. Nothing here approves a release, a deployment or an invitation.

## What the beta offers

One browser page that turns a short brief into up to three draft hypotheses with metrics, guardrails and a measurement plan. The drafts come from 33 written templates, not from AI. Nothing typed or chosen is sent or stored. There are no accounts, analytics or server.

It does not read a page, check evidence, predict a result or save work between visits. The AI gateway, its limits and the agent skill are not part of this beta.

## Readiness

| Gate | State | Evidence, or what closes it |
|---|---|---|
| Drafts say they come from templates and are not evidence | Engineering check done | On the page, on every idea and in both exports. Tested in CI |
| The package holds only the page | Engineering check done | A fixed list of files with SHA-256 checksums. No server, scoring or old script files |
| Automated keyboard, 320 px and accessibility checks | Done in Chrome | CI runs them on every change. They find only some problems |
| Automated Firefox and Safari checks | Done when CI passes on the exact commit | Main journeys at 600 px and wider. In Safari, choosing a real file on the scoring page is not covered |
| Scoring set | Frozen as set 2 | [Product evaluation](PRODUCT-EVALUATION.md) |
| Approval to send the set to practitioners | Open | ChatGPT's review, then Ramsey |
| One practitioner judges the 33 signs | Open | Ramsey, or somebody Ramsey names |
| Two other practitioners score the ideas | Open | Ramsey names them. The release criterion is in [Product evaluation](PRODUCT-EVALUATION.md) |
| Screen reader check by a person | Open | VoiceOver or NVDA, on the final version |
| Phone and 400% zoom check by a person | Open | On the final version |
| Private deployment | Open | Ramsey approves the exact commit and the place |
| Invitations and feedback route | Open | Ramsey. The Harrier CX portal repository has a shared beta kit |

Each gate closes on its own. Passing one does not imply another.

**Not needed for this beta:** sign-in, a hosted server, a real AI provider, a shared limits store and the agent skill. Each needs its own approval. The provider gates are in [AI architecture](AI-ARCHITECTURE.md#enabling-a-provider-later).

## Tester script

Use invented situations only. Enter nothing from an employer or a client.

1. **First look.** Open the page and read the top. In your own words, where do the ideas come from? What does the page not do?
2. **Draft.** Choose "SaaS landing page", "Lead completion rate", "Unclear primary call to action" and "No evidence yet". Choose "Preview synthetic input", tick the approval and choose "Generate draft hypotheses". Expect three ideas, starting with "Clarify the primary CTA".
3. **Explain one.** Pick an idea. What would you change on the page, what would you measure, and what could go wrong? What would make you doubt its reason?
4. **Change the evidence.** Choose "Analytics evidence". Expect the ideas to disappear until you preview and approve again. The next step then asks you to check the cause with qualitative review.
5. **Rule something out.** Choose "Content page", "Lead completion rate" and "High interaction effort". Under "What is on the page?", say that the form is missing. Preview, approve and generate. Expect one idea, "Simplify the first step", and a note that 2 templates were left out.
6. **Export.** Save the review packet. Would you send it to a colleague? What would you delete or add first?

Ask each tester:
- Which idea would you really test, and which would you throw away? Why?
- Which statement did you trust least?
- What did you expect to find that was missing?

With a handful of testers, the answers show problems. They do not prove demand or quality.

## Stop the beta if

- a tester takes a draft as a prediction, as AI output or as a finding about their page, because the wording was unclear,
- an export leaves out the limits that the page shows, or
- the page makes any request beyond its own files.
