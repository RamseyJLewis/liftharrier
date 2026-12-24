// Shared stop. Once tripped, it stays tripped until a person clears it outside the gateway.
export type StopReason = 'USAGE_ABOVE_ESTIMATE' | 'COST_NOT_RECORDED' | 'CLOCK_JUMPED' | 'OPERATOR';
export type StopSwitch = {
  // An early check that saves work. It decides nothing, because another process can trip the stop later.
  isTripped: () => boolean;
  // Asked once, directly before the call. Granting and tripping happen in one order for every process:
  // after trip returns, no permit is granted anywhere. A call permitted before that may still go out.
  // Only true allows the call. The reservation must come from the ledger that belongs to this switch.
  permit: (reservation: string) => boolean;
  // Each call is a separate stop, even when already stopped or for the same reason.
  trip: (reason: StopReason) => void;
};

export function createMemoryStop(): StopSwitch {
  let tripped = false;
  return { isTripped: () => tripped, permit: () => !tripped, trip: () => { tripped = true; } };
}
