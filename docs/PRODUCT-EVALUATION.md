# LiftHarrier evaluation
Status: synthetic development tool, not release approval. No person has scored the set yet.

## Run a review
1. `node scripts/evaluation.mjs build core review-1` writes `review.html`, plus `worksheet.csv` and `GUIDE.md` for anyone who prefers a spreadsheet. `core` has 39 ideas: each of the 33 templates once, plus 6 controls. `full` has 87: all 81 ideas plus 6 controls.
2. Send `review.html` to at least two experiment practitioners. They open it in a browser, score alone, and send back the finished CSV. Spreadsheet users save as comma-separated CSV.
3. `node scripts/evaluation.mjs summarize core R1=first.csv R2=second.csv` checks both sheets and prints the summary. Use reviewer numbers, not names.

The build is deterministic. A sheet made from older templates or with edited idea text is rejected.

The review page is one file with no network access. It stores nothing, so a reviewer saves a progress file to continue later. Its security policy allows only its own script and style.

## How it works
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
- Every `discuss` result was resolved and the reason was recorded.
- Reserve results were not used to tune wording. If they were, new reserve ideas were scored.

Meeting this shows that people reviewed these ideas. It does not show uplift or model quality.

## Limits
- Templates are divided into `calibration` and `reserve` before scoring. Tune wording only with calibration results. Once reserve results influence wording, new reserve ideas are needed.
- The templates are public in this repository, so the reserve set is not secret. It cannot measure a model that may have seen it.
- Kappa thresholds are not set. Choose them before the first scored review.
- The controls catch careless scoring. They do not prove expertise.

## Before any model connection
- Independent practitioner scores and recorded decisions on ideas from that model, compared with the templates.
- Authenticated server-side identity, request origin controls and revocation. Never trust a principal supplied in the request.
- Shared quota and concurrency accounting, host byte and time limits, isolation for code that ignores cancellation, and no retry amplification.
- An approved provider and configuration, a server-only secret, token and spending limits including provider-side limits where available, and an emergency stop. Agree the budget with the founder before using any key.
- User and model text stays untrusted: no tool execution, arbitrary URLs, raw page content or account integration.
- Marketplace distribution needs separate founder approval and its own security and IP review.
