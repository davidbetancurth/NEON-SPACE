type SoundName = "shoot" | "explosion" | "damage" | "pickup" | "boss";

let audioContext: AudioContext | null = null;
let muted = false;

export function setMuted(value: boolean) { muted = value; }

export function playSound(name: SoundName) {
  if (muted || typeof window === "undefined") return;
  try {
    const AudioContextClass = window.AudioContext || (window as Window & { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioContextClass) return;
    audioContext ??= new AudioContextClass();
    if (audioContext.state === "suspended") void audioContext.resume();
    const ctx = audioContext;
    const now = ctx.currentTime;
    const presets: Record<SoundName, { frequency: number; end: number; type: OscillatorType; volume: number; slide: number }> = {
      shoot: { frequency: 620, end: 0.07, type: "square", volume: 0.025, slide: 0.55 },
      explosion: { frequency: 125, end: 0.22, type: "sawtooth", volume: 0.055, slide: 0.18 },
      damage: { frequency: 190, end: 0.3, type: "triangle", volume: 0.06, slide: 0.35 },
      pickup: { frequency: 520, end: 0.16, type: "sine", volume: 0.04, slide: 1.8 },
      boss: { frequency: 95, end: 0.45, type: "sawtooth", volume: 0.045, slide: 0.7 },
    };
    const preset = presets[name];
    const oscillator = ctx.createOscillator();
    const gain = ctx.createGain();
    oscillator.type = preset.type;
    oscillator.frequency.setValueAtTime(preset.frequency, now);
    oscillator.frequency.exponentialRampToValueAtTime(Math.max(35, preset.frequency * preset.slide), now + preset.end);
    gain.gain.setValueAtTime(preset.volume, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + preset.end);
    oscillator.connect(gain);
    gain.connect(ctx.destination);
    oscillator.start(now);
    oscillator.stop(now + preset.end);
  } catch {
    // Audio is optional: unsupported devices must still be able to play.
  }
}
