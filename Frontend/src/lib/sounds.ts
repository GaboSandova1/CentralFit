const STORAGE_KEY = 'centralfit:sound-effects';

let audioContext: AudioContext | null = null;

// La preferencia se guarda por equipo (navegador). Activado por defecto.
export function areSoundsEnabled(): boolean {
  try {
    return localStorage.getItem(STORAGE_KEY) !== 'off';
  } catch {
    return true;
  }
}

export function setSoundsEnabled(enabled: boolean): void {
  try {
    localStorage.setItem(STORAGE_KEY, enabled ? 'on' : 'off');
  } catch {
    // Sin almacenamiento disponible: se mantiene el valor por defecto.
  }
}

type Note = { type: OscillatorType; frequency: number; volume: number; duration: number };

// "Plin": campanita aguda que se apaga poco a poco.
const PLIN: Note[] = [
  { type: 'sine', frequency: 1568, volume: 0.5, duration: 0.7 },
  { type: 'sine', frequency: 3136, volume: 0.15, duration: 0.35 },
];

// "PAAAN": chicharra grave, fuerte y sostenida.
const PAAAN: Note[] = [
  { type: 'sawtooth', frequency: 150, volume: 0.35, duration: 0.9 },
  { type: 'square', frequency: 153, volume: 0.25, duration: 0.9 },
];

export function scheduleSound(context: BaseAudioContext, isActive: boolean): void {
  const start = context.currentTime;

  (isActive ? PLIN : PAAAN).forEach(({ type, frequency, volume, duration }) => {
    const oscillator = context.createOscillator();
    const gain = context.createGain();
    const end = start + duration;

    oscillator.type = type;
    oscillator.frequency.value = frequency;
    gain.gain.setValueAtTime(0.001, start);
    gain.gain.linearRampToValueAtTime(volume, start + 0.01);
    // La chicharra mantiene el volumen; la campanita se desvanece desde el inicio.
    if (!isActive) gain.gain.setValueAtTime(volume, end - 0.08);
    gain.gain.exponentialRampToValueAtTime(0.001, end);

    oscillator.connect(gain).connect(context.destination);
    oscillator.start(start);
    oscillator.stop(end);
  });
}

export function playMembershipSound(isActive: boolean): void {
  if (!areSoundsEnabled()) return;

  try {
    audioContext ??= new AudioContext();
    void audioContext.resume();
    scheduleSound(audioContext, isActive);
  } catch (error) {
    // Un fallo de audio nunca debe impedir el registro de la asistencia.
    console.warn('No se pudo reproducir el sonido', error);
  }
}