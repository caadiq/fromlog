// Persist this state with the bot status so restarts do not repeat alerts.
export function nextXBotAlert(previous, failed, now = Date.now()) {
  const state = previous ? { ...previous, failures: [...(previous.failures || [])] } : {
    failures: [], notified: false, failureSince: null, stableSince: null, successes: 0,
  };
  let notice = null;
  state.failures = state.failures.filter(time => now - time <= 10 * 60000);
  if (failed) {
    state.failures.push(now);
    state.failures = state.failures.slice(-20);
    state.failureSince ??= now;
    state.stableSince = null;
    state.successes = 0;
    if (!state.notified && (now - state.failureSince >= 5 * 60000 || state.failures.length >= 3)) {
      state.notified = true;
      notice = 'failure';
    }
  } else {
    if (!previous) return { state: null, notice };
    state.failureSince = null;
    state.stableSince ??= now;
    state.successes++;
    if (state.successes >= 3 && now - state.stableSince >= 5 * 60000) {
      if (state.notified) notice = 'recovered';
      return { state: null, notice };
    }
  }
  return { state, notice };
}
