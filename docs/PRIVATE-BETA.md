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
| Automated Firefox and Safari checks | Done when CI passes on the exact commit | Main journeys at 600 px and wider |
| No unintended requests from the package | Done in Chrome and Firefox when CI passes on the exact commit | The served files match the package checksums. The browser's own request log shows only those files, and shows a deliberate outside request. Safari has no such log here, so there CI sees only the page's resource list and its server's log. This is observation of the tested steps, not network isolation |
| Safari opens a real saved file | Open | A person, in Safari on a Mac, on the final version: open the scoring page, score one idea with made-up scores, choose "Save progress file", reload, and choose that file under "Continue from a progress file". Expect "Progress file opened." and the same scores. CI passes the contents in memory instead |
| Scoring set | Frozen as set 2 | [Product evaluation](PRODUCT-EVALUATION.md) |
| Approval to send the set to practitioners | Open | ChatGPT's review, then Ramsey |
| One practitioner judges the 33 signs | Open | Somebody Ramsey names. The steps and messages are in the [practitioner handoff](PRACTITIONER-HANDOFF.md) |
| Two other practitioners score the ideas | Open | Ramsey names them. The set must then pass the release check in [Product evaluation](PRODUCT-EVALUATION.md): a finished review, and every template accepted. A rejected or revised idea leaves the beta, or is rewritten and reviewed again |
| Founder usability session | Open | Ramsey, about 18 minutes with the [session page](FOUNDER-SESSION.md) |
| Screen reader check by a person | Open | VoiceOver or NVDA, on the final version |
| Phone and 400% zoom check by a person | Open | On the final version |
| Private deployment | Open | Ramsey approves the exact commit and the place |
| Invitations and feedback route | Open | Ramsey. The Harrier CX portal repository has a shared beta kit |

Each gate closes on its own. Passing one does not imply another.

**Not needed for this beta:** sign-in, a hosted server, a real AI provider, a shared limits store and the agent skill. Each needs its own approval. The provider gates are in [AI architecture](AI-ARCHITECTURE.md#enabling-a-provider-later).

## Usability session

Give the tester only the [tester tasks](BETA-TESTER-TASKS.md). They do not say what should happen. **Do not show testers this page.**

Keep this apart from scoring. A usability session asks whether people understand the page. The practitioners who judge the signs or score the ideas follow the [product evaluation](PRODUCT-EVALUATION.md) instead, and do not take part in a session before they finish. Never count a tester's opinion as a score.

### Moderator checklist

Do this yourself before each session, on the version that the tester will use. If a result differs, stop and report it.

| Task | Expected result |
|---|---|
| 2 | Three ideas, starting with "Clarify the primary CTA" |
| 4 | The ideas disappear until you preview and approve again. The next step then asks to check the cause with qualitative review |
| 5 | One idea, "Simplify the first step", and a note that 2 templates were left out |
| 6 | The packet says UNREVIEWED and holds the same ideas as the page |

During the session, do not explain, confirm or correct. Write down what the tester says and does before you answer a question. Listen for these points, and do not suggest them:
- Task 1: the ideas come from written templates, not from AI, and the page does not read a site or predict a result.
- Task 3: the tester can name one change, one measure, one risk and one sign that the reason is wrong.

With a handful of testers, the answers show problems. They do not prove demand or quality.

## Stop the beta if

- a tester takes a draft as a prediction, as AI output or as a finding about their page, because the wording was unclear,
- an export leaves out the limits that the page shows, or
- the page makes any request beyond its own files.
