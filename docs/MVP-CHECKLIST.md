# LiftHarrier MVP checklist

The shared goal: a practitioner turns page context and a goal into grounded experiment ideas, keeps them in a backlog and hands over tickets. A passing test or a public preview does not make the MVP complete.

| Part of the journey | State | Evidence or what is missing |
|---|---|---|
| Describe the page, goal, problems and own evidence | Built, unreleased | `demo/opportunities.mjs`, up to nine problems on one page, each with its own evidence |
| The page's own words | Built, unreleased | Six to nine fields, depending on page and goal, copied by hand. Contact details, links, long numbers and keys are refused |
| What the person saw on the page | Built, unreleased | A yes or no on what each idea assumes. Yes moves it up, no sets it aside |
| Different ideas for each marked problem | Built, unreleased | Every problem on every page type gives at least one idea |
| Order with visible reasons | Built, unreleased | Fixed rules, no score and no predicted lift |
| Control, new version, metrics, guardrail, effort | Built | From the existing templates and measurement plan |
| Choose, adapt, sort, save and reopen | Built, unreleased | `demo/backlog.mjs`, a file the person keeps |
| Tickets as Markdown and JSON | Built, unreleased | With checks for "ready to build" |
| Ideas from the person's own AI chat | Built, unreleased | Tried with made-up answers, including four that Claude wrote from the prompt. Not tried by a person with a chat product |
| Useful ideas, judged by people | **Open** | One reviewer for the signs and two scorers for frozen set 2, and the usefulness test |
| Complete journey by Ramsey | **Open** | Not yet asked for. It needs the reviewed version |
| Screen reader, real phone, zoom, Safari | **Open** | People have to check these |
| Words sent from the page without copying | **Open** | [Design proposed](EXTENSION-DESIGN.md). Not accepted, no product code |
| Direct use of a model | **Open** | [Design proposed](BYOM-DESIGN.md). Mock only |

The workspace is a separate page, `demo/workspace.html`. The public package leaves it out, and its files are unchanged. Build it with `node scripts/build-workspace.mjs <new-folder>`.
