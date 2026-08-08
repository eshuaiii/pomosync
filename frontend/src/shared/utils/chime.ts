let audioContext: AudioContext | null = null;

// Browsers only allow audio after a user gesture, so grab a context on the
// first interaction and keep it for the session.
function unlockAudio() {
  if (!audioContext) {
    try {
      audioContext = new AudioContext();
    } catch {
      return;
    }
  }
  if (audioContext.state === "suspended") {
    audioContext.resume().catch(() => {});
  }
}

if (typeof window !== "undefined") {
  window.addEventListener("pointerdown", unlockAudio, { capture: true });
  window.addEventListener("keydown", unlockAudio, { capture: true });
}

function bellNote(
  ctx: AudioContext,
  frequency: number,
  startAt: number,
  peak: number
) {
  for (const [ratio, level] of [
    [1, 1],
    [2, 0.35],
    [3, 0.12],
  ]) {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = "sine";
    osc.frequency.value = frequency * ratio;
    gain.gain.setValueAtTime(0.0001, startAt);
    gain.gain.exponentialRampToValueAtTime(peak * level, startAt + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, startAt + 1.4);
    osc.connect(gain).connect(ctx.destination);
    osc.start(startAt);
    osc.stop(startAt + 1.5);
  }
}

export function playChime() {
  if (!audioContext) {
    try {
      audioContext = new AudioContext();
    } catch {
      return;
    }
  }
  const ctx = audioContext;
  if (ctx.state === "suspended") {
    ctx.resume().catch(() => {});
  }

  const now = ctx.currentTime;
  bellNote(ctx, 523.25, now, 0.18);
  bellNote(ctx, 659.25, now + 0.14, 0.16);
  bellNote(ctx, 783.99, now + 0.28, 0.14);
}
