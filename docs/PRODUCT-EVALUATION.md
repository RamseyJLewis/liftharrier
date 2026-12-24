# LiftHarrier evaluation
Status: synthetic development tool, not release approval. Set 1 is frozen. No person has judged or scored it yet.

## Frozen set 1
The set was frozen on 2026-12-24, before anyone judged or scored it. `evaluation/frozen.mjs` holds its digests, and a test fails when an idea, a sign, the rubric or the measurement plan changes without a new entry. `build` and `summarize` say whether a set is frozen. Never send out one that is not.

Freezing says what people look at. It does not say that the ideas are good, and it does not approve sending them to anyone. Ramsey and the independent reviewer approve that separately.

1. After that approval, an experiment practitioner judges the 33 signs in `demo/templates.mjs`:
   - Could the change move it through the reason, without guaranteeing the move?
   - Do both arms have the same chance to show it, within a fixed window?
   - Could it move for another reason, such as fewer page interactions?
   - Who is in the denominator, how are missing survey answers analyzed, and what time limit applies to people who never submit a form?

   This person should not score the set later, because they will have influenced it.
2. If their comments change anything, that becomes frozen set 2, and set 1 is not scored. Row IDs reject sheets from another set.
3. Two other practitioners score the newest frozen set.

## Run a review
1. `node scripts/evaluation.mjs build core review-1` writes `review-R1.html` and `review-R2.html`, plus a numbered worksheet and `GUIDE.md` for anyone who prefers a spreadsheet. Add a number from 2 to 10 for more reviewers. `core` has 39 ideas: each of the 33 templates once, plus 6 controls. `full` has 87: all 81 ideas plus 6 controls.
2. Send each of at least two experiment practitioners the page with their own number. They open it in a browser, score alone, and send back the finished CSV. Spreadsheet users save as comma-separated CSV.
3. `node scripts/evaluation.mjs summarize core R1=first.csv R2=second.csv` checks both sheets and prints the summary. Use reviewer numbers, not names.

The build is deterministic. A sheet made from older templates or with edited idea text is rejected.

The review page is one file with no network access. It stores nothing, so a reviewer saves a progress file to continue later. Its security policy allows only its own script and style. Opening a progress file never replaces different answers without asking, and any edit made meanwhile cancels it.

CSV files are written so that a note cannot run as a spreadsheet formula. A cell that starts like one gets a leading apostrophe, and both readers remove it again.

## How it works
- **Opposite orders.** R1 and R2 see the same ideas in exactly opposite orders, and so do R3 and R4. Within a pair, no idea is always early or always late. With an odd number of reviewers, the last one has no partner.
- **One rubric.** The review packet and the worksheet use `demo/rubric.mjs`. Every dimension says what earns 0, 1 and 2.
- **Counted by template.** The 81 ideas come from 33 templates, so rows are not independent. Totals count templates, and a template takes the decision of its worst row.
- **Hidden controls.** Six flawed ideas, one per dimension, are mixed in unmarked. All six pass the automatic text rules. A reviewer who gives full marks to more than one of them needs recalibration.
- **Agreement.** The summary gives exact agreement and linear-weighted kappa for each pair. Kappa is null when both reviewers gave one same score throughout, and it can look low when almost every score is the same. Read both numbers.
- **Fixed decisions.** Any 0 rejects. Scores two points apart must be discussed. Any 1 needs revision. All 2s accept.
- **No overall score.** The summary never says that an idea will work or that a release is approved.

## Release criterion
Results count toward a release only when all of these hold:
- At least two independent reviewers completed the same set. One reviewer gives no agreement evidence.
- Each reviewer passed the control check. Anyone marked `recalibrate` reviews the guide and scores again.
- Every dimension shows `enough` agreement: a linear-weighted kappa of at least 0.6, or at least 90% exact agreement. For a `low` dimension, the reviewers discuss what the scores mean, the guide is improved, and other ideas are scored again.
- Every `discuss` result was resolved and the reason was recorded.
- Reserve results were not used to tune wording. If they were, new reserve ideas were scored.

Meeting this shows that people reviewed these ideas. It does not show uplift or model quality.

## Limits
- Templates are divided into `calibration` and `reserve` before scoring. Tune wording only with calibration results. Once reserve results influence wording, new reserve ideas are needed.
- The templates are public in this repository, so the reserve set is not secret. It cannot measure a model that may have seen it.
- The agreement limits were set before any score existed. They are a convention, and with 33 templates the estimates are rough.
- Hiding the controls is operational only. They are absent from the reviewer files, but anyone who reads this public repository can find them. Ask reviewers not to look, and never tell them which ideas are controls.
- Scoring 39 ideas is tiring. Opposite orders spread that effect between two reviewers but do not remove it, and the files do not record breaks or whether a reviewer kept the order.
- Formula protection covers a file opened as comma-separated. A spreadsheet that splits on another character can still misread notes, so open the files with comma as the separator.
- Scores in automated tests and CI screenshots are synthetic. Never add them to a summary or report them as results.
- The controls catch careless scoring. They do not prove expertise.

## Before any model connection
- Independent practitioner scores and recorded decisions on ideas from that model, compared with the templates.
- Authenticated server-side identity, request origin controls and revocation. Never trust a principal supplied in the request.
- Shared quota and concurrency accounting, host byte and time limits, isolation for code that ignores cancellation, and no retry amplification.
- An approved provider and configuration, a server-only secret, token and spending limits including provider-side limits where available, and an emergency stop. Agree the budget with the founder before using any key.
- User and model text stays untrusted: no tool execution, arbitrary URLs, raw page content or account integration.
- Marketplace distribution needs separate founder approval and its own security and IP review.
