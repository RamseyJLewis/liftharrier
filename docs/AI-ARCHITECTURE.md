# LiftHarrier AI architecture
Status: **Proposed. Mock only.** No provider is connected, no key exists and no network call is made. Nothing here is deployed.

```mermaid
flowchart LR
  A[Approved brief<br/>fixed choices only] --> B[Request boundary<br/>identity, size, quota, time]
  B --> C[Gateway<br/>emergency stop, budget]
  C --> D[Fixed prompt]
  D --> E[Provider adapter<br/>mock only]
  E --> F[Output checks<br/>size, JSON, proposal rules]
  F --> G[Trusted assembly<br/>metrics, evidence, order]
  G --> H[Draft for human review]
```

## Parts
| File | Job | In-memory today, needed for production |
|---|---|---|
| `server/ideate-service.ts` | Checks identity, size, quota, concurrency and time | Real authentication and a host with its own limits |
| `server/ai/contract.ts` | Provider interface with fixed error codes | A reviewed adapter for each provider |
| `server/ai/prompt.ts` | Builds the prompt from fixed strings | Prompt review and a new version for each change |
| `server/ai/quota.ts` | Sliding 60-second request limits | A store shared by all instances |
| `server/ai/budget.ts` | Reserves and settles cost in micro-dollars | An atomic shared ledger |
| `server/ai/gateway.ts` | Runs one call and checks the output | A shared stop flag |

## Cost controls
1. The worst case is reserved first: every input byte counted as a token, a fixed allowance, and the maximum output. The call is refused if it would pass the call, person, day or month limit.
2. Reported usage replaces the reservation. If a call fails, times out or reports invalid usage, the full reservation stays charged.
3. There is one attempt per request and no automatic retry.
4. The emergency stop, the automatic stop and cancellation are checked before the reservation and again right before the call. Only the exact value `true` allows a call. If the second check stops it, no call is made and the reservation is released.
5. If usage passes the estimate, or a cost cannot be recorded, the gateway stops until it is restarted after investigation.

These are application controls. A bug or a second instance could still overspend, so a real provider also needs a hard limit in the provider account where one is offered.

## Enabling a provider later
`createGateway` rejects every provider whose kind is not `mock`, and there is no setting that changes this. Enabling one takes a reviewed code change plus all of these:
- Ramsey approves the provider, model, data terms and monthly budget.
- Authentication, the shared quota, the shared ledger and the stop flag are built and tested.
- The adapter passes the cases in `tests/ai-gateway.test.mjs`, disables SDK retries, honors cancellation and keeps its key on the server.
- The byte-based token estimate is confirmed for that provider, including hidden or reasoning tokens that are billed as output.
- Practitioners score ideas from that model with the evaluation worksheet.

## Known limits
- The in-memory quota and ledger are for development. They reset on restart, are not shared between instances and are not production cost controls.
- A stop that arrives after a call has started does not recall it. That call stays charged.
- A call that ignores cancellation holds its slot until it ends. Synchronous code cannot be interrupted without a separate worker.
- Mock prices are invented to test arithmetic. They are not vendor prices.
- A provider that wrongly marks itself `mock` would pass the check, so adapters need code review.
