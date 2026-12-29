export interface ClickTrackerState {
  timestamps: number[];
}

export const DEFAULT_SECRET_CLICKS_REQUIRED = 5;
export const DEFAULT_SECRET_WINDOW_MS = 3000;

/**
 * Records a click timestamp and determines whether 5 consecutive clicks
 * occurred within the configured rolling time window.
 */
export function registerConsecutiveClick(
  state: ClickTrackerState,
  now = Date.now(),
  requiredClicks = DEFAULT_SECRET_CLICKS_REQUIRED,
  windowMs = DEFAULT_SECRET_WINDOW_MS
): { triggered: boolean; nextState: ClickTrackerState; count: number } {
  const recent = state.timestamps.filter((ts) => now - ts <= windowMs);
  const updated = [...recent, now];
  if (updated.length >= requiredClicks) {
    return {
      triggered: true,
      nextState: { timestamps: [] },
      count: 0,
    };
  }
  return {
    triggered: false,
    nextState: { timestamps: updated },
    count: updated.length,
  };
}
