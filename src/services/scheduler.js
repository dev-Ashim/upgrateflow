// Central simulated scheduler. The only timer for automations lives here, not in page components.
// AppContext starts it once with a tick function that runs whatever is due.
// It is deterministic: a tick only runs executions whose scheduled time has passed,
// and the Automation pages also offer "Run due automations" to trigger a tick by hand.

const TICK_MS = 5000;
let timer = null;

/** Starts the scheduler. Returns a stop function. Only one scheduler runs at a time. */
export function startScheduler(tick, every = TICK_MS) {
  stopScheduler();
  timer = setInterval(() => tick(Date.now()), every);
  return stopScheduler;
}

export function stopScheduler() {
  if (timer) clearInterval(timer);
  timer = null;
}

/** Small pause used to show a "processing" state in simulations. Kept here so UI code never sets timers. */
export const simulateLatency = (ms = 900) => new Promise(r => setTimeout(r, ms));
