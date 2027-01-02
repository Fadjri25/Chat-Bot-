export function triggerHaptic(ms = 10) {
  try {
    if (
      typeof navigator !== 'undefined' &&
      typeof navigator.vibrate === 'function'
    ) {
      navigator.vibrate(ms);
    }
  } catch {
    // No-op on browsers that restrict or lack vibration API (e.g. iOS Safari)
  }
}
