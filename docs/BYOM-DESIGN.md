# Bring your own model

**Status: step 1 is built and unreleased. Everything about keys is a proposal.** LiftHarrier contacts no AI provider and accepts no key. The [AI architecture](AI-ARCHITECTURE.md) and its gateway stay the only path to a model.

| Way to work | State |
|---|---|
| No AI: templates | Public |
| Your existing AI chat: copy a prompt, paste the answer | Built in the unreleased workspace |
| Choice of provider and model | Mock names only (`server/ai/provider-choice.ts`) |
| Your own API key | Design below. No code, and it needs separate approval |
| Models on your own computer | Later |

## 1. Your existing AI chat

1. LiftHarrier writes the prompt in the browser and shows all of it.
2. The person confirms that they read it, then copies or saves it. LiftHarrier sends nothing.
3. They paste it into any chat. That provider's terms apply, and the page says so.
4. They paste the answer back. Code checks its form and wording. Good ideas stay, and each rejected one gets a reason.
5. LiftHarrier adds metrics, measurement and evidence status. The model supplies none of them.
6. The person confirms their own check of each idea before it can enter the backlog.

| Rule | How |
|---|---|
| One set of rules | The mock gateway and this prompt share `demo/proposal-prompt.mjs`. The gateway's prompt is unchanged, still version 6 |
| Answer belongs to these answers | The prompt has a short code made from the brief, and the answer must repeat it. It catches mix-ups. It is not a security feature |
| Nothing hidden | The text on screen is exactly the text that is copied |
| Evidence is not sent | The prompt leaves out how the person knows about a problem, because that can invite invented support |
| Own words are data | They are quoted as JSON and marked as information. This lowers the risk of a chat following them, but can't prevent it |
| Origin stays visible | Ideas are labeled as written by an AI chat. Which chat is the person's statement and isn't checked |

**What it can't do.** The wording rules miss most bad text that they weren't written for ([LH-014](DECISIONS.md)). The checks for private data find common slips only. The person has to read the prompt and every idea. Claude wrote four ideas from one prompt while building this, and all four passed. Nobody has tried it in a chat product yet.

## 2. A subscription is not API access

Read on 2026-12-30. Check again before any pilot.

- Claude: Anthropic [doesn't permit](https://code.claude.com/docs/en/legal-and-compliance) other products to offer Claude.ai sign-in or to use subscription credentials for their users. Products should use API keys.
- Some paid plans now include monthly API credits, for example [Claude Max, Ultra and Team](https://platform.claude.com/docs/en/about-claude/api-credits-for-subscribers) and [ChatGPT Pro and Business](https://help.openai.com/en/articles/20001626-api-credits-benefit-for-eligible-chatgpt-subscriptions). They belong to an API organization, so they still need an API key. They run out, and bought credits are used afterwards.

So LiftHarrier never asks for a chat password, cookie or session token, and never says that a subscription is enough for direct access.

## 3. Your own API key: proposal

### Life of a key
| Moment | Rule |
|---|---|
| Entry | Only by a signed-in, invited person, in a password field on the reviewed HTTPS page. Never in a chat, file, address or issue |
| Transport | Once, in the body of one request to the app server. That route logs no body, and no error repeats it |
| Storage | Memory of one server process, for one session. No database, disk, cache, browser storage or crash dump |
| Binding | Person, session, provider and model. Each use checks all four, so another person's session can't reach it |
| Use | Only inside the adapter, for one fixed provider address. Redirects are refused |
| End | Disconnect, sign-out, 30 minutes without use, 8 hours in total, loss of access, emergency stop or restart |
| Afterwards | LiftHarrier drops its reference. JavaScript can't promise that every copy in memory is wiped, so the page also tells people to revoke the key at the provider |

Memory in one process means that a restart or a second server asks for the key again. That is deliberate for a pilot. Serverless hosting may not fit this rule, and storing keys would need its own review.

### Each request
1. The person sees every field, the provider, the model, the limits and the highest estimated cost. Without a known price there is no request.
2. They approve that one request. The approval covers an exact digest of the text, provider, model and limits, works once and ends after five minutes.
3. The existing gateway runs: access, quota, reservation, stop, one attempt, time limit, output checks. No retry and no other model.
4. The answer goes through the same proposal rules as today and is labeled with provider and model.

Checking a key costs a request too, so there is no "test connection" button without the same approval.

### Threats
| Threat | Control | What remains |
|---|---|---|
| Key leaks through logs, errors, exports or analytics | Key kept in a type that prints as `[hidden]`, no request bodies in logs, tests that search every output for a dummy key | New code or a hosting tool may log it, so hosting settings need review |
| Another person uses the key | Binding to person and session on every use, isolation tests with two people | A fault in sign-in would break this |
| A script on the page steals the key | Own scripts only, strict content policy, field cleared after sending | A harmful browser extension can still read it |
| Requests go to another address | Addresses fixed in the server's code, no redirects, no address from the person | A fault at the provider |
| Page text or an answer gives instructions | No tools or web access for the model, strict output form, trusted assembly | Bad wording that passes the rules, so a person reviews |
| Unexpected cost | Worst case reserved first, daily and monthly limits per person, one attempt, stop | The provider's bill can differ. A limit at the provider is the real cap |
| Someone sends a stolen key | Invited people only, limits, record without the key | LiftHarrier can't tell who owns a key |
| Replayed or changed approval | Digest, single use, short life | None known |
| Memory of the server is read | One process, short life, no dumps | An attacker with server access gets keys in use |

### Limits at the provider
The page would ask for a separate, restricted key with its own limit.
- OpenAI documents [hard limits](https://developers.openai.com/api/docs/guides/spend-limits) for an organization, a project or a single key. Recorded spending can still go slightly over.
- Anthropic documents [spending limits per workspace](https://platform.claude.com/docs/en/about-claude/api-credits-for-subscribers), and [warns](https://support.claude.com/en/articles/9767949-api-key-best-practices-keep-your-keys-safe-and-secure) that giving a key to a tool gives its developer access to the account.

### First pilot
**Proposal: OpenAI, with one key made only for the pilot,** because a hard limit on that one key keeps a mistake smallest. Claude wrote this proposal, and ChatGPT reviews it. Ramsey decides. Anthropic with its own workspace is a close alternative.

Before the first real request:
- [ ] ChatGPT accepts this design and the exact adapter.
- [ ] The provider's terms allow a hosted tool to use a key that its user enters. Not confirmed for either provider.
- [ ] Data use, retention and region are written down for the exact model.
- [ ] Sign-in, shared limits and the stop work on the real host.
- [ ] Tests pass with a dummy key and no network: two people, disconnect, expiry, redaction, unknown model, changed approval, time limit, bad output.
- [ ] Practitioners set the quality bar before they see any model's ideas.
- [ ] Ramsey approves the provider, model, test account and spending limit.

## Tests today
`tests/workspace.test.mjs` and `scripts/browser-check-workspace.mjs` cover the prompt and import. `tests/provider-choice.test.mjs` covers refusal of unknown models, extra fields such as a key or address, and paid adapters. All use made-up data and no network.
