let context;

export function audio(enabled) {
  if (!enabled) return context?.suspend().catch(() => {});
  if (!window.AudioContext) return;
  context ??= new AudioContext();
  context.resume().catch(() => {});
}

export function sound(kind, speed) {
  if (context?.state !== 'running') return;
  const notes = { wall: [360], floor: [155], touch: [1550], win: [660, 880, 1320] };
  notes[kind].forEach((hz, i) => {
    const start = context.currentTime + i * 0.1;
    const end = start + (kind === 'win' ? 0.25 : 0.12);
    const wave = context.createOscillator();
    const gain = context.createGain();
    wave.type = 'triangle';
    wave.frequency.value = hz;
    gain.gain.setValueAtTime(Math.min(0.22, speed * 0.035), start);
    gain.gain.exponentialRampToValueAtTime(0.0001, end);
    wave.connect(gain).connect(context.destination);
    wave.start(start);
    wave.stop(end);
  });
}
