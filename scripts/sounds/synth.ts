/** A few simple instruments, which are all that the game's sounds are made from. */

/** Samples for each second. Enough for machines and voices, in half the space of a CD. */
export const RATE = 22_050;
const LOUDEST = 0.89;

export type Samples = Float32Array;
/** The value of a sound at a moment, in seconds. */
export type Wave = (seconds: number) => number;

export const silence = (seconds: number): Samples => new Float32Array(Math.round(seconds * RATE));

export function draw(seconds: number, wave: Wave): Samples {
  const out = silence(seconds);
  for (let index = 0; index < out.length; index++) out[index] = wave(index / RATE);
  return out;
}

export const sine = (hertz: number, seconds: number, phase = 0): number =>
  Math.sin((hertz * seconds + phase) * Math.PI * 2);

/** A buzz: a note with this many overtones, each softer than the last. */
export function buzz(hertz: number, seconds: number, overtones: number, softness = 1): number {
  let sum = 0;
  for (let each = 1; each <= overtones; each++) {
    sum += sine(hertz * each, seconds, each * 0.13) / each ** softness;
  }
  return sum;
}

/** Noise that is the same every time. */
export function noise(seconds: number, seed: number): Samples {
  let state = seed;
  return draw(seconds, () => {
    state = (state * 16_807) % 2_147_483_647;
    return (state / 2_147_483_647) * 2 - 1;
  });
}

/** Keeps the part of a sound that is near one pitch. A higher `focus` keeps less. */
export function near(input: Samples, hertz: number, focus: number): Samples {
  const turn = (2 * Math.PI * hertz) / RATE;
  const alpha = Math.sin(turn) / (2 * focus);
  const [a0, a1, a2] = [1 + alpha, -2 * Math.cos(turn), 1 - alpha];
  const out = new Float32Array(input.length);
  let [x1, x2, y1, y2] = [0, 0, 0, 0];
  input.forEach((x, index) => {
    const y = (alpha * x - alpha * x2 - a1 * y1 - a2 * y2) / a0;
    [x2, x1, y2, y1] = [x1, x, y1, y];
    out[index] = y;
  });
  return out;
}

/** Softens everything above one pitch. */
export function below(input: Samples, hertz: number): Samples {
  const share = 1 - Math.exp((-2 * Math.PI * hertz) / RATE);
  let held = 0;
  return input.map((x) => (held += (x - held) * share));
}

/** Adds sounds together, each with its own strength. */
export function mix(...parts: readonly (readonly [Samples, number])[]): Samples {
  const out = new Float32Array(Math.max(...parts.map(([samples]) => samples.length)));
  for (const [samples, strength] of parts) {
    samples.forEach((x, index) => (out[index] = (out[index] as number) + x * strength));
  }
  return out;
}

export const shaped = (input: Samples, shape: Wave): Samples =>
  input.map((x, index) => x * shape(index / RATE));

/** Fades from 1 to 0, and is about a third after this many seconds. */
export const dying = (seconds: number, length: number): number =>
  seconds < 0 ? 0 : Math.exp(-seconds / length);

/** Puts a short sound at a moment in a longer one. Past the end, it carries on from the start. */
export function strike(into: Samples, at: number, sound: Samples, strength = 1): void {
  const from = Math.round(at * RATE);
  sound.forEach((x, index) => {
    const place = (from + index) % into.length;
    into[place] = (into[place] as number) + x * strength;
  });
}

/** Blends the end into the start, so that nobody can hear where a loop begins again. */
export function loop(input: Samples, blend = 0.35): Samples {
  const over = Math.round(blend * RATE);
  const length = input.length - over;
  const out = input.slice(0, length);
  for (let index = 0; index < over; index++) {
    const share = index / over;
    out[index] =
      (input[index] as number) * Math.sin((share * Math.PI) / 2) +
      (input[length + index] as number) * Math.cos((share * Math.PI) / 2);
  }
  return out;
}

/** Makes the loudest moment of every sound the same. */
export function level(input: Samples): Samples {
  const most = input.reduce((max, x) => Math.max(max, Math.abs(x)), 0) || 1;
  return input.map((x) => (x / most) * LOUDEST);
}

/** One channel, 16 bits. Every browser can play it, and no licence is needed to write it. */
export function toWav(samples: Samples): Buffer {
  const out = Buffer.alloc(44 + samples.length * 2);
  out.write('RIFF', 0);
  out.writeUInt32LE(36 + samples.length * 2, 4);
  out.write('WAVEfmt ', 8);
  out.writeUInt32LE(16, 16);
  out.writeUInt16LE(1, 20);
  out.writeUInt16LE(1, 22);
  out.writeUInt32LE(RATE, 24);
  out.writeUInt32LE(RATE * 2, 28);
  out.writeUInt16LE(2, 32);
  out.writeUInt16LE(16, 34);
  out.write('data', 36);
  out.writeUInt32LE(samples.length * 2, 40);
  samples.forEach((x, index) => {
    out.writeInt16LE(Math.round(Math.min(1, Math.max(-1, x)) * 32_767), 44 + index * 2);
  });
  return out;
}
