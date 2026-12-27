// Lyd når pausen er over, og skjermen som holder seg på under økten. Begge deler er tillegg: feiler de, virker appen som før.
/** @type {AudioContext|null} */ let audio = null;
/** iPhone tillater bare lyd som er klargjort av et trykk. Kalles når et sett fullføres. */
export function armSound() {
  try {
    const s = /** @type {any} */ (navigator).audioSession; if (s) s.type = 'transient'; // spiller over musikk uten å stoppe den
    audio ??= new AudioContext(); audio.resume().catch(() => {});
  } catch { audio = null; }
}
export function chime() {
  const a = audio; if (!a || document.visibilityState !== 'visible') return;
  a.resume().then(() => {
    for (const [at, hz] of [[0, 660], [0.18, 880]]) {
      const o = a.createOscillator(), g = a.createGain(), t = a.currentTime + at;
      o.frequency.value = hz; g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.35, t + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.3);
      o.connect(g).connect(a.destination); o.start(t); o.stop(t + 0.32);
    }
  }).catch(() => {});
}

/** @type {WakeLockSentinel|null} */ let lock = null;
let busy = false, tried = 0, want = false;
/** Kalles jevnlig. Systemet slipper låsen selv når appen skjules, så den tas på nytt etterpå. @param {boolean} on */
export function keepAwake(on) {
  want = on;
  if (!on) { lock?.release().catch(() => {}); lock = null; return; }
  if (lock || busy || !navigator.wakeLock || document.visibilityState !== 'visible' || Date.now() - tried < 15000) return;
  busy = true; tried = Date.now();
  navigator.wakeLock.request('screen').then((l) => { lock = l; l.addEventListener('release', () => { if (lock === l) { lock = null; tried = 0; } }); if (!want) keepAwake(false); }, () => {}).finally(() => { busy = false; });
}
