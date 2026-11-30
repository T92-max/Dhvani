/**
 * Gentle haptic vibration feedback on every state change for senior tactile confidence.
 * Safely no-ops on devices/browsers without Vibration API support.
 */
function vibratePattern(pattern: number | number[]) {
  try {
    if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
      navigator.vibrate(pattern);
    }
  } catch {
    // Ignore vibration restrictions
  }
}

export const haptics = {
  tap: () => vibratePattern(20),
  listenStart: () => vibratePattern([25, 45, 25]),
  confirm: () => vibratePattern([35, 30, 55]),
  success: () => vibratePattern([30, 35, 70]),
  cancel: () => vibratePattern([45, 30, 35]),
  alert: () => vibratePattern([90, 60, 90, 60, 90]),
  error: () => vibratePattern([60, 40, 60]),
};
