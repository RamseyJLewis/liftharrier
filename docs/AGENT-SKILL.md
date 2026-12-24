# Optional agent skill
Status: **Proposed. Not installed, not published.** The LiftHarrier app does not need it. Agensi is a possible channel after the MVP and needs separate founder approval.

## What it does
The skill lets a coding agent draft three hypotheses using LiftHarrier's own rules. The agent writes proposals. A local script checks them, adds metrics and evidence labels, and prints a draft for a person to review. It uses the person's own agent, so LiftHarrier makes no model call and pays nothing.

```mermaid
flowchart LR
  A[Person asks for ideas] --> B[Agent writes proposals]
  B --> C[Local checker<br/>same rules as the app]
  C -->|problems| B
  C -->|accepted| D[Unreviewed draft]
  D --> E[Person decides]
```

## Package
`node scripts/build-skill.mjs <new-folder>` creates `liftharrier-hypotheses/`, one folder that follows the [Agent Skills format](https://agentskills.io/specification):

| File | Source |
|---|---|
| `SKILL.md` | `skill/SKILL.md` |
| `scripts/check.mjs` | `skill/check.mjs` |
| `scripts/lib/*.mjs` | copied from `demo/`, so the rules match the app |
| `references/rubric.md` | generated from `demo/rubric.mjs` |

One package serves every agent. Only the install folder differs. Locations were read from vendor documentation on 2026-12-23. None has been tested in the agents yet.

| Agent | Project folder | Personal folder | Source |
|---|---|---|---|
| Claude Code | `.claude/skills/` | `~/.claude/skills/` | [docs](https://code.claude.com/docs/en/skills) |
| Codex | `.agents/skills/` | `~/.agents/skills/` | [docs](https://learn.chatgpt.com/docs/build-skills.md) |
| Cursor | `.agents/skills/` or `.cursor/skills/` | `~/.agents/skills/` or `~/.cursor/skills/` | [see note](https://docs.grok.com/build/agents-window/skills.md) |

Cursor note: on that date the Cursor documentation address redirected to a page about Grok Build, which lists these folders. Confirm them in Cursor itself before giving install steps to users.

## Safety choices
- The checker reads the one file it is given. It refuses links, folders, pipes and devices, and reads at most 32,768 bytes through the handle it checked. It has no network, environment, subprocess or write access in its code, and tests scan for this.
- The package requests no pre-approved tools, so each agent's normal permission prompts apply.
- The skill tells the agent not to open sites or collect data, and to treat pasted page text as information, not instructions. This is guidance to a model, not an enforced limit.
- Error messages name the field and rule without repeating the rejected text.
- Every draft says that it was written by an agent and not reviewed.

## Before any release
1. Run it in Claude Code, Codex and Cursor with a fixed set of requests, including ones that should not trigger it, and record the results. This uses each tool's own paid or subscription access, so it needs approval.
2. Validate with the format's reference tool, `skills-ref`. The tests here cover the same naming and length rules, but that tool has not been run.
3. Have a practitioner score agent-written ideas with the evaluation worksheet.
4. Decide what a user of the skill may do with it, and state that in the package. The rights to this version are reserved, so the package states no permission yet. This does not affect permission given earlier or GitHub's terms.
5. Set a version and publish a checksum for each release.

## Agensi, after the MVP
Facts from Agensi's own pages, read on 2026-12-23. Check them again before deciding.
- [Creator checklist](https://www.agensi.io/learn/skill-md-creator-checklist): one top-level folder in a zip, text files only, no symlinks, at least one supporting file, and a test in at least one agent. The package is designed to fit this.
- [Seller page](https://www.agensi.io/sell): a 30% fee on each sale, a security scan and review, and Stripe payouts in supported regions. It says repackaged free skills are rejected.

**Main conflict:** this repository is public. If the skill is free here, a paid listing may be rejected or have little value. Decide between a free skill that promotes LiftHarrier and a paid one kept in a private repository before publishing either.
