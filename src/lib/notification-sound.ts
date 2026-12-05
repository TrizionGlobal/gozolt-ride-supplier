const SOUND_PREF_KEY = 'gozolt_notification_sound';
export const NOTIFICATION_SOUND_EVENT = 'gozolt-notification-sound-changed';

/** Returns whether notification sound alerts are enabled (default: true). */
export function isNotificationSoundEnabled(): boolean {
  if (typeof window === 'undefined') return true;
  return localStorage.getItem(SOUND_PREF_KEY) !== 'false';
}

/** Persists the notification sound preference and notifies active listeners. */
export function setNotificationSoundEnabled(enabled: boolean): void {
  if (typeof window === 'undefined') return;
  localStorage.setItem(SOUND_PREF_KEY, enabled ? 'true' : 'false');
  window.dispatchEvent(new CustomEvent(NOTIFICATION_SOUND_EVENT, { detail: enabled }));
}

/** Plays a two-tone notification chime using Web Audio API when sound is enabled. */
export function playNotificationSound(force = false): void {
  if (typeof window === 'undefined') return;
  if (!force && !isNotificationSoundEnabled()) return;
  try {
    const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.type = 'sine';
    osc.frequency.setValueAtTime(587.33, ctx.currentTime);
    osc.frequency.setValueAtTime(880, ctx.currentTime + 0.15);
    gain.gain.setValueAtTime(0.2, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.6);
    osc.start(ctx.currentTime);
    osc.stop(ctx.currentTime + 0.6);
  } catch (err) {
    console.warn('Unable to play notification sound:', err);
  }
}
