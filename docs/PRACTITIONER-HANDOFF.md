# Practitioner handoff for frozen set 2

For the operator. **Do not send anything yet.** The independent reviewer must accept the set and Ramsey must approve sending it and name the people. Everything here is synthetic: no client data, no real page and no real provider.

Never forward this page. It explains things that reviewers must not know.

## Who
| Person | Does | Must not |
|---|---|---|
| Practitioner A | Judges the 33 signs, first | Score the set later |
| Practitioners B and C | Score the ideas alone, after A | Talk to each other before both sheets are in, or join a usability session before that |

All three run experiments in their work. The operator is not one of them.

## Step 1: A judges the signs
1. Send the sign sheet, `liftharrier-33-signs.csv`, with message 1. It has one row for each of the 33 templates in `demo/templates.mjs`.
2. When it comes back, count the rows: 33 answered, and no names or client details.
3. If A found nothing to change, continue with step 2. If any sign, idea or plan changes, stop. That becomes frozen set 3, and it goes back to the independent reviewer before anyone scores it.

> **Message 1**
> Thank you for helping with LiftHarrier. The attached sheet lists 33 invented test ideas. Each has a reason and a sign that could show whether the reason holds. For each row, please answer the three yes or no questions and say whom to count. Add a better sign if you know one. Nobody has measured these ideas, so please do not judge whether they would win. Please leave out names, clients and real results.

## Step 2: B and C score
1. Build the files from the approved commit: `node scripts/evaluation.mjs build core review-1`. It must say "This is frozen set 2." If it does not, stop.
2. Send B only `review-R1.html` and C only `review-R2.html`, with message 2. The orders differ, so do not swap them.
3. The page says that some ideas are flawed on purpose. Never say which or how many, and do not discuss any idea before both sheets are back.

> **Message 2**
> Thank you for helping with LiftHarrier. Please open the attached page in a browser. It works offline and sends nothing. It shows 39 invented test ideas and explains six questions, each scored 0, 1 or 2. Please score alone, in the given order, and take breaks. The page stores nothing, so use "Save progress file" before you close it. When you are done, send back the finished CSV file. Please leave names, clients and real results out of the notes. The project's source code is public. Please do not look at it before you finish.

## Step 3: Check the result
1. Save the sheets as `first.csv` and `second.csv`. Keep them unchanged, outside the public repository.
2. Run `node scripts/evaluation.mjs release core R1=first.csv R2=second.csv`.
3. Read `open` first. For rows that are not resolved, B and C talk, then each saves a second sheet with only those scores changed and the reason in the note. Run the command again with `R1-final=` and `R2-final=` added.
4. Report `reviewComplete` and `qualityMet` separately. A finished review can still reject every idea.

| Result | Next |
|---|---|
| Review not complete | Close the reasons in `open`. Do not quote any score |
| Complete, quality not met | Remove or rewrite each listed template, freeze the next set, and review it again |
| Complete, quality met | A person confirms that reserve results did not shape any wording. Then Ramsey decides |

## Stop and ask if
- the build names another set or none,
- somebody sends real customer data or a real page. Delete the file and ask for a clean one, or
- a reviewer has seen the source code, the controls or the other person's scores.

Nobody has timed these steps. Ask A, B and C how long they needed.
