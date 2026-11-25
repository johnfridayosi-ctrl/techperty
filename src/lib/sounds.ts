/**
 * Sound synthesis utilities using the Web Audio API.
 * Requires no external audio files or network requests, with zero latency.
 */

/**
 * Plays a unique, uplifting celebratory multi-tone chime/beep
 * when a member claims their daily login reward (+5 points).
 * 
 * Sound structure:
 * - Subtle tactile sub-pop (150Hz -> 60Hz, 50ms) for physical weight
 * - 4-stage ascending major arpeggio (F#5, A#5, C#6, F#6) with micro-pitch rise
 * - Warm harmonic resonance (sine + triangle layering)
 * - Shimmering crystal tail with smooth exponential decay
 */
export function playDailyClaimSound() {
  if (typeof window === "undefined") return;

  try {
    const AudioContextClass =
      window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioContextClass) return;

    const ctx = new AudioContextClass();

    // Browser autoplay policy requires user-gesture context resume
    if (ctx.state === "suspended") {
      ctx.resume().catch(() => {});
    }

    const now = ctx.currentTime;

    // Master volume control (gentle, warm, non-intrusive)
    const masterGain = ctx.createGain();
    masterGain.gain.setValueAtTime(0.25, now);

    // Warm low-pass filter to eliminate any harsh edge frequencies
    const filter = ctx.createBiquadFilter();
    filter.type = "lowpass";
    filter.frequency.setValueAtTime(3800, now);
    filter.Q.setValueAtTime(1.2, now);

    masterGain.connect(filter);
    filter.connect(ctx.destination);

    // 1. Tactile sub-pop (gives the beep satisfying physical weight)
    const subOsc = ctx.createOscillator();
    const subGain = ctx.createGain();
    subOsc.type = "sine";
    subOsc.frequency.setValueAtTime(150, now);
    subOsc.frequency.exponentialRampToValueAtTime(50, now + 0.05);

    subGain.gain.setValueAtTime(0.3, now);
    subGain.gain.exponentialRampToValueAtTime(0.001, now + 0.05);

    subOsc.connect(subGain);
    subGain.connect(masterGain);
    subOsc.start(now);
    subOsc.stop(now + 0.055);

    // 2. Ascending 4-tone crystal melody (F# Major: F#5 -> A#5 -> C#6 -> F#6)
    const chordNotes = [
      { freq: 739.99, start: 0.00, dur: 0.12, gain: 0.22, type: "sine" as OscillatorType },      // F#5
      { freq: 932.33, start: 0.065, dur: 0.14, gain: 0.24, type: "triangle" as OscillatorType },  // A#5
      { freq: 1108.73, start: 0.13, dur: 0.16, gain: 0.26, type: "sine" as OscillatorType },     // C#6
      { freq: 1479.98, start: 0.195, dur: 0.36, gain: 0.32, type: "sine" as OscillatorType },    // F#6 (peak chime)
    ];

    chordNotes.forEach(({ freq, start, dur, gain, type }) => {
      const osc = ctx.createOscillator();
      const oscGain = ctx.createGain();

      osc.type = type;

      // Start at base frequency and subtle upward pitch ramp (+3%) for cheerful lift
      const noteTime = now + start;
      osc.frequency.setValueAtTime(freq, noteTime);
      osc.frequency.exponentialRampToValueAtTime(freq * 1.03, noteTime + dur * 0.5);

      // Smooth envelope attack and exponential decay
      oscGain.gain.setValueAtTime(0.0001, noteTime);
      oscGain.gain.linearRampToValueAtTime(gain, noteTime + 0.015);
      oscGain.gain.exponentialRampToValueAtTime(0.0001, noteTime + dur);

      osc.connect(oscGain);
      oscGain.connect(masterGain);

      osc.start(noteTime);
      osc.stop(noteTime + dur + 0.01);
    });

    // 3. Shimmer overtone on the final peak (harmonic overtone at ~2217Hz)
    const shimmerTime = now + 0.20;
    const shimmerOsc = ctx.createOscillator();
    const shimmerGain = ctx.createGain();

    shimmerOsc.type = "sine";
    shimmerOsc.frequency.setValueAtTime(2217.46, shimmerTime);
    shimmerOsc.frequency.exponentialRampToValueAtTime(2230.00, shimmerTime + 0.4);

    shimmerGain.gain.setValueAtTime(0.0001, shimmerTime);
    shimmerGain.gain.linearRampToValueAtTime(0.12, shimmerTime + 0.02);
    shimmerGain.gain.exponentialRampToValueAtTime(0.0001, shimmerTime + 0.45);

    shimmerOsc.connect(shimmerGain);
    shimmerGain.connect(masterGain);

    shimmerOsc.start(shimmerTime);
    shimmerOsc.stop(shimmerTime + 0.46);

    // Auto-close audio context after sound completes to free memory
    setTimeout(() => {
      if (ctx.state !== "closed") {
        ctx.close().catch(() => {});
      }
    }, 1000);
  } catch (err) {
    console.warn("[Sound] Web Audio daily claim beep error:", err);
  }
}
