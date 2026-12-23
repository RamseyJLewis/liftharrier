// Automatic stop. Once tripped, it stays tripped until a person clears it outside the gateway.
export type StopReason = 'USAGE_ABOVE_ESTIMATE' | 'COST_NOT_RECORDED';
export type StopSwitch = {
  // Read right before every call. An error counts as stopped.
  isTripped: () => boolean;
  trip: (reason: StopReason) => void;
};

export function createMemoryStop(): StopSwitch {
  let tripped = false;
  return { isTripped: () => tripped, trip: () => { tripped = true; } };
}
