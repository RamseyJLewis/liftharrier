// Mock-only request boundary; not a running server or a production auth system.
// The trusted runtime supplies authentication and enforces its own ingress/request limits.
import { MAX_REQUEST_BYTES, validateApprovedBrief, assembleProposals, templateProposals, measurementContract, draftContext, DRAFT_SCHEMA } from '../demo/core.mjs';
import { authorized, validPrincipal } from './access.ts';
import type { Authorize } from './access.ts';
import { GatewayError, boundedInt } from './ai/contract.ts';
import type { Brief } from './ai/contract.ts';
import { createMemoryQuota } from './ai/quota.ts';
import type { QuotaStore } from './ai/quota.ts';

type Config = {
  authenticate: (request: Request) => string | null;
  authorize: Authorize; // Separate, trusted capability check, never inferred from sign-in alone.
  // Pass createGateway(...) here to use a mock provider with budget and output checks.
  mock?: (brief: Brief, signal: AbortSignal, principal: string) => unknown | Promise<unknown>;
  quota?: QuotaStore;
  // Requests that may look up a permission, per person and in total, counted before the lookup and apart from
  // the quota. One request looks up twice at most: before the body is read and before the draft is written.
  // so a refused account cannot cause unlimited work and does not use up anyone's drafts.
  // By default four times the draft limits, but never above what the counter allows (100 per person, 1000 in total).
  lookups?: QuotaStore;
  now?: () => number;
  timeoutMs?: number;
  userLimit?: number;
  globalLimit?: number;
  concurrentLimit?: number;
  // Unsettled calls to the counters and the permission check, in total and per person.
  openCallLimit?: number;
  openCallsPerPrincipal?: number;
  principalLimit?: number;
};
const errors = {
  METHOD_NOT_ALLOWED: 405, UNAUTHORIZED: 401, FORBIDDEN: 403, UNSUPPORTED_MEDIA: 415,
  BODY_TOO_LARGE: 413, INVALID_REQUEST: 400, RATE_LIMITED: 429,
  BUSY: 503, TIMEOUT: 504, MOCK_FAILED: 502, INVALID_MOCK_OUTPUT: 502,
  DISABLED: 503, BUDGET_EXCEEDED: 429,
  // The templates have nothing for this brief. A valid answer, not a failure.
  NO_APPLICABLE_TEMPLATE: 422
} as const;
type ErrorCode = keyof typeof errors;
class Failure extends Error {
  code: ErrorCode;
  constructor(code: ErrorCode) { super(code); this.code = code; }
}
function response(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), { status, headers: {
    'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store',
    'X-Content-Type-Options': 'nosniff'
  } });
}
function invalid(code: ErrorCode): Response { return response({error:code}, errors[code]); }
async function readJson(request: Request, signal: AbortSignal): Promise<unknown> {
  const length = request.headers.get('content-length');
  if (length !== null && (!/^\d+$/.test(length) || Number(length) > MAX_REQUEST_BYTES)) throw new Failure('BODY_TOO_LARGE');
  if (!request.body) throw new Failure('INVALID_REQUEST');
  const reader = request.body.getReader();
  const bytes = new Uint8Array(MAX_REQUEST_BYTES);
  let used = 0;
  const cancel = () => { void reader.cancel().catch(() => {}); };
  signal.addEventListener('abort', cancel, {once:true});
  try {
    if (signal.aborted) throw new Failure('TIMEOUT');
    while (true) {
      const part = await reader.read();
      if (signal.aborted) throw new Failure('TIMEOUT');
      if (part.done) break;
      if (part.value.byteLength + used > MAX_REQUEST_BYTES) throw new Failure('BODY_TOO_LARGE');
      bytes.set(part.value, used); used += part.value.byteLength;
    }
    try { return JSON.parse(new TextDecoder('utf-8', {fatal:true}).decode(bytes.subarray(0,used))); }
    catch { throw new Failure('INVALID_REQUEST'); }
  } finally {
    signal.removeEventListener('abort', cancel);
    cancel();
    reader.releaseLock();
  }
}
const gatewayErrors: Record<GatewayError['code'], ErrorCode> = {
  DISABLED: 'DISABLED', FORBIDDEN: 'FORBIDDEN', BUDGET_EXCEEDED: 'BUDGET_EXCEEDED', TIMEOUT: 'TIMEOUT',
  PROVIDER_FAILED: 'MOCK_FAILED', PROVIDER_REFUSED: 'MOCK_FAILED', INVALID_OUTPUT: 'INVALID_MOCK_OUTPUT'
};
// Runs lookups, permission checks and quota counts. The caller waits only until the deadline, but a call that
// has started counts as open until it really settles, however long that takes. When too many are open, no new
// one starts. So a dependency that hangs gets a fixed number of calls and not one more for each request.
const LATE = Symbol('late'), FULL = Symbol('full');
function createOpenCalls(limit: number, perPrincipal: number) {
  const open = new Map<string, number>();
  let total = 0;
  return async function call<T>(principal: string, signal: AbortSignal, start: () => Promise<T>): Promise<T | typeof LATE | typeof FULL> {
    if (signal.aborted) return LATE;
    const own = open.get(principal) ?? 0;
    if (total >= limit || own >= perPrincipal) return FULL;
    total++; open.set(principal, own + 1);
    const close = () => { total--; const left = open.get(principal)! - 1; if (left) open.set(principal, left); else open.delete(principal); };
    // An async wrapper turns a direct throw into a rejection. A late failure is handled here.
    const work = (async () => start())();
    work.then(close, close);
    let stop = () => {};
    const aborted = new Promise<typeof LATE>(resolve => { stop = () => resolve(LATE); signal.addEventListener('abort', stop, { once: true }); });
    try { return await Promise.race([work, aborted]); } finally { signal.removeEventListener('abort', stop); }
  };
}
export function createMockService({authenticate,authorize,mock=templateProposals,now=Date.now,timeoutMs=2000,userLimit=5,globalLimit=30,concurrentLimit=2,openCallLimit=concurrentLimit*4,openCallsPerPrincipal=concurrentLimit,principalLimit=100,quota=createMemoryQuota({userLimit,globalLimit,principalLimit}),lookups=createMemoryQuota({userLimit:Math.min(100,userLimit*4),globalLimit:Math.min(1000,globalLimit*4),principalLimit:Math.min(1000,principalLimit*10)})}: Config) {
  if (typeof authenticate !== 'function' || typeof authorize !== 'function' || typeof mock !== 'function' || typeof now !== 'function' || typeof quota?.take !== 'function' || typeof lookups?.take !== 'function') throw Error('INVALID_SERVICE_CONFIG');
  boundedInt(timeoutMs, 1, 10000); boundedInt(concurrentLimit, 1, 10); boundedInt(openCallLimit, 1, 40); boundedInt(openCallsPerPrincipal, 1, openCallLimit);
  const call = createOpenCalls(openCallLimit, openCallsPerPrincipal);
  let active = 0;
  return async function handle(request: Request): Promise<Response> {
    if (request.method !== 'POST') return invalid('METHOD_NOT_ALLOWED');
    let principal: string | null;
    try { principal = authenticate(request); } catch { return invalid('UNAUTHORIZED'); }
    if (!validPrincipal(principal)) return invalid('UNAUTHORIZED');
    if (request.headers.get('content-type')?.split(';')[0]?.trim().toLowerCase() !== 'application/json') return invalid('UNSUPPORTED_MEDIA');
    let timestamp: number;
    try { timestamp = now(); } catch { return invalid('BUSY'); }
    if (!Number.isFinite(timestamp)) return invalid('BUSY');
    // Take the concurrency slot first and synchronously, because a shared quota store is asynchronous.
    if (active>=concurrentLimit) return invalid('BUSY');
    active++;
    const controller=new AbortController();
    let timer: ReturnType<typeof setTimeout>;
    const work = (async () => {
      const { signal } = controller;
      // Each step gives the reason to refuse, or null to go on.
      const step = async (start: () => Promise<boolean>, no: ErrorCode): Promise<ErrorCode | null> => {
        try {
          const answer = await call(principal, signal, start);
          return answer === LATE || signal.aborted ? 'TIMEOUT' : answer === FULL ? 'BUSY' : answer === true ? null : no;
        } catch { return 'BUSY'; }
      };
      const count = (store: QuotaStore) => step(() => store.take(principal,timestamp), 'RATE_LIMITED');
      const permission = () => step(() => authorized(authorize, principal), 'FORBIDDEN');
      const refused = await count(lookups) ?? await permission() ?? await count(quota);
      if (refused) return invalid(refused);
      let input;
      try { input=validateApprovedBrief(await readJson(request,controller.signal)); }
      catch (error) { return invalid(error instanceof Failure ? error.code : 'INVALID_REQUEST'); }
      if (controller.signal.aborted) return invalid('TIMEOUT');
      // The account may have been revoked while the request body or quota store was pending.
      const revoked = await permission();
      if (revoked) return invalid(revoked);
      let raw: unknown;
      // Only the built-in templates can have no match. The same text from another source stays a failure.
      const noMatch = (error: unknown) => mock === templateProposals && error instanceof Error && error.message === 'NO_APPLICABLE_TEMPLATE';
      try { raw=await mock(input.brief,controller.signal,principal); }
      catch (error) { return invalid(error instanceof GatewayError ? gatewayErrors[error.code] : noMatch(error) ? 'NO_APPLICABLE_TEMPLATE' : 'MOCK_FAILED'); }
      if (controller.signal.aborted) return invalid('TIMEOUT');
      try {
        const ideas=assembleProposals(raw,input.brief);
        return response({schema:DRAFT_SCHEMA,mode:'server-mock',brief:input.brief,context:draftContext(input.brief,ideas),measurement:measurementContract(input.brief),ideas});
      }
      catch { return invalid('INVALID_MOCK_OUTPUT'); }
    })();
    // A timed-out mock that ignores cancellation holds its slot until it truly settles.
    // The host still needs isolation/quotas to handle synchronous or non-cooperative tasks.
    const settled = work.then(result=>{active--;return result;},()=>{active--;return invalid('MOCK_FAILED');});
    const deadline = new Promise<Response>(resolve=>{
      timer=setTimeout(()=>{controller.abort();resolve(invalid('TIMEOUT'));},timeoutMs);
    });
    try { return await Promise.race([settled,deadline]); } finally { clearTimeout(timer!); }
  };
}

