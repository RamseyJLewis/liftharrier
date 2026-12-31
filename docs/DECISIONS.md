# LiftHarrier decisions
Status of every entry: **Proposed**. Ramsey accepts decisions after independent review.

## LH-001: Models and templates write proposals, trusted code writes hypotheses
**Context.** The first validator checked the shape of a complete hypothesis. It accepted a hypothesis about revenue under an engagement metric, a measurement note that said to stop once p was below 0.05, hidden bidirectional text, and "increase conversions by 20%".

**Decision.** An author, template or model, supplies only title, variant, rationale, effort, prerequisite and guardrail. Code adds the hypothesis sentence, metrics, measurement, order, evidence status and next step.

**Consequence.** Those fields cannot contradict the brief. Text can still be wrong or unhelpful, so a person must review it.

## LH-002: No predicted impact and no numeric priority score
**Context.** No baseline, traffic or behavior is observed, so an impact number would be invented.

**Decision.** Pick templates by page type and goal, then order by estimated effort. Every idea says that impact is unknown.

**Consequence.** The order is a starting point for discussion, not a forecast. Revisit when a team can supply measured inputs.

## LH-003: Evidence is self-reported and labeled that way
**Decision.** The brief records what evidence the author says they have. It changes the suggested next step, and every export says that the evidence was not inspected. No value means "verified".

## LH-004: Pattern checks are a filter, not a guarantee
**Decision.** Reject hidden Unicode, markup, links, contacts, numeric lift, certainty, unsupported authority, deceptive patterns and instruction text. Prefer rejecting harmless text over accepting a known bad pattern.

**Limits.** English only. Paraphrases can pass, so output stays untrusted and is rendered as text.

## LH-005: Count templates, not rows, in evaluation
**Context.** 81 ideas share 33 templates. Treating rows as independent would overstate how much was reviewed.

**Decision.** Split and count by template, use the worst row, and report agreement and controls without an overall score.

## LH-006: One provider-neutral gateway, mock only
**Decision.** Adapters implement one small interface without vendor types. The gateway owns the emergency stop, budget, single attempt and output checks. Paid providers are rejected in code, with no setting to allow them.

**Consequence.** Connecting a provider needs a visible code change and approval. See [AI architecture](AI-ARCHITECTURE.md).

## LH-007: Reserve the worst-case cost before every call
**Decision.** Charge the full estimate first and lower it only when valid usage is reported.

**Consequence.** Failed calls can count for more than they cost. That is preferred to spending more than the limit.

## LH-008: TypeScript as a locked development dependency
**Context.** Node runs the server files by removing types, so type errors were never checked.

**Decision.** Pin `typescript` and `@types/node`, install without scripts, and type-check in CI. The product still has no runtime dependency.

## LH-009: One optional skill package built from product code
**Decision.** Build a single Agent Skills folder for every agent and copy the checker rules from the app at build time. Keep agent-specific settings out until a test shows they are needed. Publish nothing before the MVP.

**Consequence.** The skill and app apply the same rules. See [agent skill](AGENT-SKILL.md).

## LH-010: Ask what is on the page instead of reading the page
**Context.** Ideas need elements such as a form or reviews. Reading a live page needs a separate privacy and security review.

**Decision.** Ask the author about a short, fixed list of elements, limited to those that affect the current brief. Anything not stated is unknown. Missing elements remove ideas, and confirmed ones favor ideas. No free text, address or page content is accepted.

**Consequence.** Ideas fit better without any capture. The answers are the author's word, so every output says that nothing was inspected. A brief can return fewer than three ideas.

## LH-011: Durable limits in SQLite first
**Context.** The in-memory limits reset on restart, so a crash loop could spend the budget repeatedly.

**Decision.** Add one SQLite store for quota, budget and the automatic stop, and one set of tests that every store must pass. Choose the hosted store when hosting is approved.

**Consequence.** Restart and multi-process safety are tested now, without a new package or a cloud service. Several machines still need a shared store.

## LH-012: Permit each call and keep every reservation
**Context.** Review showed that a late cost was dropped when the month changed, that an existing file kept unsafe permissions, and that a stop from another process could arrive between the check and the call.

**Decision.** Never rewrite a reservation or its period, and keep 13 months. Refuse an unsafe file instead of repairing it. Order permits and stops with one lock, so a stop means "no new calls", not "no calls in progress".

**Consequence.** Limits are stricter: a clock that moves back a day blocks calls, and a loose folder blocks startup. A permitted call can still go out after a stop.

## LH-013: Every idea says how its reason could fail
**Context.** The rubric asks whether a reason is specific enough to be wrong, but ideas named only a primary metric and a general diagnostic one. A win could then be credited to a reason that nobody checked.

**Decision.** Each proposal names one sign to compare in both arms and the direction it should move. Code rejects a sign that repeats the guardrail or a metric. The change should plausibly move the sign through the reason, but must not guarantee the move. Both arms need the same chance to show it within a fixed window, and missing answers are reported, not counted as a no. Trusted text says that it is proposed, unverified and not proof.

**Consequence.** Teams learn more from wins and losses, but a sign is weak evidence either way. No clear move can come from low power or missing answers. Most signs need a short survey, which adds work and can miss people who do not answer. Code cannot tell whether a sign only tracks the change, so a person must judge that. The scoring set changed, so earlier scoring files no longer match. Nobody had scored it.

## LH-014: Wider text rules, and a person's checklist for what they miss
**Context.** The rules caught 1 of 40 new bad examples. They missed claimed observations, amounts in words, copied letters from other alphabets, unfair targeting and common deceptive designs.

**Decision.** Add rules for those groups and keep the examples as tests. Measure once with 30 further bad examples that no rule was written for, and keep the misses in `evaluation/text-rule-cases.mjs`. Agent-written drafts start with a list that a person must check. It covers the problem and its evidence, other causes of a difference, the guardrail, and honest and fair wording.

**Consequence.** All 40 examples are now rejected, but only 2 of the 30 further ones. A word list does not generalize, so passing it must never be shown as approval, and adding more words is not the way to make model output safe. Before a real provider is used, a person or a separately tested classifier must judge each idea. The examples were written by the same author as the rules, so real misses may differ. The rules are a wording check, not a safety approval.

In a further set of 30 harmless texts about removing, forbidding or explaining bad practices, 13 were rejected. One was an error in a new rule and is fixed. The other 12 are kept as known false alarms: an exception for "remove" or "not" would let bad text through behind those words. This set had the same author too, so it is not independent evidence. Someone else should write the next one.

## LH-015: An operator command to stop and resume AI calls
**Context.** The shared stop survived restarts, but nobody could trip or clear it without editing the database, and clearing it would have erased the reason. Review of the first version showed that a repeated stop got no new number, so an old number could clear it.

**Decision.** Add a local command with status, stop, reconcile and clear. Every stop is a new event in a history that cannot be edited. Clearing needs the newest number, every reason and a note. Calls with unknown cost must be reconciled, or accepted by their exact number while they stay charged in full. Such calls are kept past the 13 months until resolved, and each reconciliation keeps the estimate it replaced. The gateway gets no way to clear or reconcile.

**Consequence.** Resuming is slower on purpose and leaves a record. A lost call cannot block forever, but accepting it is a visible choice. Anyone with the server account can use the command, and the note does not identify the person. A wrong reconciled cost can free budget, so a real provider needs a bill that shows single calls, and a second person or an import to confirm it. The file layout is now version 5, and older files are refused. None is in use.

## LH-016: Keep the rights to the new version
**Context.** The README said MIT, but the repository had no license file.

**Decision.** Ramsey chose on 2026-12-24 to reserve all rights for the version from December 2026 onward. The original scripts keep the MIT terms named in their README.

**Consequence.** The new version comes with no open-source license. GitHub users can still view and fork the public repository under GitHub's terms, so this does not stop copies on GitHub. It takes back no permission given earlier: draft branches named MIT until this change, and copies taken before it may stay under those terms. Third-party packages keep their own licenses and notices. Ramsey can still choose an open-source license later.

## LH-017: Freeze the scoring set before anyone sees it
**Context.** The plan was to freeze the set after a practitioner judged the 33 signs. Review asked that nobody receives a set that is still changing.

**Decision.** Freeze set 1 now, by digest, with a test. A practitioner's comments lead to set 2 instead of silent edits. Set the agreement limits now, before any score exists.

**Consequence.** Everyone can name exactly what they reviewed. A useful comment costs a new set. Freezing approves neither the ideas nor sending them out.

## LH-018: Freeze the hidden labels and rules, and require acceptance
**Context.** Review found two gaps. The digest of set 1 did not cover the split, the controls' flaws or the scoring rules, so changing them after scoring could change the result unnoticed. The release criterion also passed when reviewers agreed to reject every idea.

**Decision.** Put the labels, the guide, the reviewer orders and a versioned scoring policy into the digest, and all but the orders into every row ID. Withdraw set 1 and freeze set 2 with the same ideas. Add a release check that reports a finished review and accepted quality separately. Every template that ships must be accepted, and a rejected or revised one has to leave the set or be rewritten and reviewed in a new set.

**Consequence.** One weak template blocks the release until it is removed or rewritten. Any such change means a new review of the whole set, because old scores do not carry over. That is slow, but no result can come from rules that were changed afterwards. The check still cannot tell whether reserve results influenced wording, and it approves nothing.

## LH-019: Context as fixed answers beside the frozen templates
**Status.** Proposed. Needs independent review.

**Context.** Ramsey found the drafts acceptable but only moderately useful, and expected more from specific input. Free text would allow that, but it could carry client data, and templates cannot use it without a model. The 33 templates belong to frozen scoring set 2, so rewriting them would end that set.

**Decision.** Add five optional questions with fixed answers. Keep the matching rules, examples and checks in `demo/context.mjs`, outside the templates. Where the problem shows outweighs device and arrival. An idea beyond what the team can change is left out. Each example is invented and labeled so. Text from a model or an agent gets no example and is never said to fit. The prompt gains the same fixed labels (version 6), and paid providers stay rejected.

**After ChatGPT's source review of `007a271`.** Every template now has a listed level of change, in four steps from editing existing text to changing how the page works, and an unknown template is an error. What to watch is written for each goal or left empty. An idea that does not act on the stated problem is called an alternative starting point. For text from a model or an agent, nobody has checked the stated limit, so each idea says `unverified-needs-human-review`. No text filter tries to judge that. Examples about policies, privacy, security, authorship or advertising show the required information in both versions and ask for the owner's confirmation.

**Consequence.** Drafts differ by situation without new privacy risk, and a brief without answers gives the ideas of set 2. The context layer is unscored: acceptance of set 2 would not cover how ideas are matched, ordered or illustrated, so a release needs a separate review of that. `evaluation.mjs context` writes 13 example briefs for it, apart from the scoring sets. Only nine kinds of offer have examples.

## LH-020: Several problems per page, each with its own evidence
**Status.** Proposed. Needs independent review.

**Context.** One brief allowed one kind of friction and one evidence level, and gave three ideas. A practitioner looks at one page with several problems and knows more about some than about others.

**Decision.** Let the person mark every problem with its own evidence. Run the existing brief once for each problem and join the results. Order by fixed rules: evidence held, number of problems, fit with devices and arrival, confirmed page elements, then effort. Show the reasons for each idea and no score. The templates, brief schema and draft schema stay as they are.

**Consequence.** Nine to twelve ideas when every problem is marked, each traceable to a template and a problem. The order is a convention, not a forecast, and practitioners haven't judged it.

## LH-021: Short own words, and a backlog that rebuilds its ideas
**Status.** Proposed. Needs independent review.

**Context.** Fixed answers can't make a ticket ready to build. Free text can carry private data.

**Decision.** Allow three short facts about the page and three short notes for each idea. Refuse contact details, links, long numbers, keys and hidden characters, and ask people to leave out confidential text. Keep everything in the tab and in files that the person saves. A saved file holds answers and choices, and every idea is built again when it is opened.

**Consequence.** A changed file can't put words into LiftHarrier's templates. A new template version may refuse an old file. The checks find common slips, not every private detail.

## LH-022: Bring your own model starts with copy and paste
**Status.** Proposed. Needs independent review.

**Context.** Ramsey wants people to use the model access they already have. A chat subscription doesn't let another product act for the person.

**Decision.** Offer a prompt that is shown in full and an import that checks the answer. Share one set of rules with the mock gateway. Label imported ideas with their origin, and require the person's own check. Keys, providers and direct calls stay out. See [bring your own model](BYOM-DESIGN.md).

**Consequence.** It works with any chat and costs LiftHarrier nothing. It takes two manual steps, and the wording rules miss most bad text, so the person's check matters.

## LH-023: The page's own words, and a yes or no for each assumption
**Status.** Proposed. Needs independent review. Changes LH-020 and LH-021.

**Context.** Ideas from templates stay general unless they start from the target page. Each template already names what it assumes about the page.

**Decision.** Ask for the wording that an idea would change or depend on, copied by the person. Copied words prove that their page element exists. Let the person say whether each assumption is true. "Yes" ranks after evidence and before the number of problems. "No" sets the idea aside, where it can be brought back. One fixed list marks button labels that fit almost any button. It gives a reason to look and doesn't change the order. A yes or no holds only for the facts it was given for: changing the page type, goal, copied words or elements drops all of them, and a changed problem drops those that are no longer asked. Saved backlog items keep their own state. The prompt for the person's own AI chat contains the same words and statements.

**Consequence.** Ideas, tickets and prompts quote the page. LiftHarrier still sees nothing itself, and the person's answers can be wrong. The context, backlog, ticket and portable prompt formats move to version 2. Files from version 1 were never released and are refused.

## LH-024: An extension may receive only words that a person selects
**Status.** Proposed. Needs independent review.

**Context.** A reader that finds headlines or terms by itself has to read the whole page. Five structural answers are safe but change almost nothing.

**Decision.** Use the browser's right-click menu, which hands over the selected text without a script in the page. Refuse form fields and frames. Show the words before they are used. See the [extension design](EXTENSION-DESIGN.md).

**Consequence.** Very few permissions, and the person controls each word. It saves only copying and pasting, so it's worth building only if that turns out to be a real obstacle.
