import { addressOf } from '../addresses.ts';
import { useSettings } from '../stores/settings.ts';
import type { Voice } from './hearing.ts';

/** Seconds for a sound to come up, change or die away. Any faster would click. */
const EASE = 0.12;
const MUSIC_EASE = 0.9;
/** Music stays behind the sounds of the park. */
const MUSIC_STRENGTH = 0.55;

interface Playing {
  readonly source: AudioBufferSourceNode;
  readonly gain: GainNode;
  readonly pan: StereoPannerNode;
}

/**
 * Plays sounds. Make one only after the Player has pressed or clicked something, because pages must
 * stay silent until then. Each sound is downloaded the first time that it is needed.
 */
export class Mixer {
  readonly #context = new AudioContext();
  readonly #master = this.#context.createGain();
  readonly #music = this.#context.createGain();
  readonly #effects = this.#context.createGain();
  readonly #buffers = new Map<string, AudioBuffer | 'loading' | 'failed'>();
  readonly #voices = new Map<string, Playing>();
  #tune: { readonly name: string; readonly playing: Playing } | undefined;
  readonly #stop: () => void;

  constructor() {
    this.#music.connect(this.#master);
    this.#effects.connect(this.#master);
    this.#master.connect(this.#context.destination);
    const follow = ({ masterVolume, musicVolume, effectsVolume } = useSettings.getState()) => {
      // What people hear is nearer to the square of the strength than to the strength itself.
      this.#ease(this.#master.gain, masterVolume ** 2);
      this.#ease(this.#music.gain, musicVolume ** 2 * MUSIC_STRENGTH);
      this.#ease(this.#effects.gain, effectsVolume ** 2);
    };
    follow();
    this.#stop = useSettings.subscribe((state) => follow(state));
  }

  /** Stops all sound for a page that nobody is looking at, and starts it again. */
  rest(isResting: boolean): void {
    const change = isResting ? this.#context.suspend() : this.#context.resume();
    // Browsers refuse while the page is on its way out, and by then it does not matter.
    change.catch(() => undefined);
  }

  /** Plays exactly these sounds, changing whatever is playing now into them. */
  play(voices: readonly Voice[]): void {
    const wanted = new Set(voices.map(({ key }) => key));
    for (const [key, playing] of this.#voices) {
      if (wanted.has(key)) continue;
      this.#voices.delete(key);
      this.#end(playing, EASE);
    }
    for (const { key, sound, strength, side, rate } of voices) {
      let playing = this.#voices.get(key);
      if (!playing) {
        playing = this.#begin(sound, this.#effects, true);
        if (!playing) continue;
        this.#voices.set(key, playing);
      }
      this.#ease(playing.gain.gain, strength);
      this.#ease(playing.pan.pan, side);
      this.#ease(playing.source.playbackRate, rate);
    }
  }

  /** Plays a sound from beginning to end. */
  once(sound: string, strength = 0.8, side = 0): void {
    const playing = this.#begin(sound, this.#effects, false);
    if (!playing) {
      // It is worth hearing a moment late, but not much later than that.
      if (this.#buffers.get(sound) === 'loading') {
        setTimeout(() => {
          const late = this.#begin(sound, this.#effects, false);
          late?.gain.gain.setValueAtTime(strength, this.#context.currentTime);
        }, 400);
      }
      return;
    }
    playing.gain.gain.setValueAtTime(strength, this.#context.currentTime);
    playing.pan.pan.setValueAtTime(side, this.#context.currentTime);
  }

  /** Changes the music, or stops it. It has to be asked for until the tune has been downloaded. */
  tune(name: string | undefined): void {
    if (this.#tune?.name === name) return;
    if (this.#tune) this.#end(this.#tune.playing, MUSIC_EASE);
    this.#tune = undefined;
    // Nobody needs to download music that they have turned off.
    if (name === undefined || useSettings.getState().musicVolume === 0) return;
    const playing = this.#begin(name, this.#music, true);
    if (!playing) return;
    this.#ease(playing.gain.gain, 1, MUSIC_EASE);
    this.#tune = { name, playing };
  }

  dispose(): void {
    this.#stop();
    this.#context.close().catch(() => undefined);
  }

  #begin(sound: string, to: AudioNode, isLoop: boolean): Playing | undefined {
    const buffer = this.#buffer(sound);
    if (!buffer) return undefined;
    const source = this.#context.createBufferSource();
    source.buffer = buffer;
    source.loop = isLoop;
    const gain = this.#context.createGain();
    gain.gain.value = 0;
    const pan = this.#context.createStereoPanner();
    source.connect(gain).connect(pan).connect(to);
    // Two Rides of the same kind should not run in step.
    source.start(0, isLoop && to === this.#effects ? Math.random() * buffer.duration : 0);
    return { source, gain, pan };
  }

  #end({ source, gain }: Playing, seconds: number): void {
    this.#ease(gain.gain, 0, seconds);
    source.stop(this.#context.currentTime + seconds * 5);
  }

  #ease(param: AudioParam, value: number, seconds = EASE): void {
    param.setTargetAtTime(value, this.#context.currentTime, seconds);
  }

  #buffer(sound: string): AudioBuffer | undefined {
    const known = this.#buffers.get(sound);
    if (known) return typeof known === 'string' ? undefined : known;
    this.#buffers.set(sound, 'loading');
    fetch(addressOf(`sounds/${sound}.wav`))
      .then(async (response) => {
        if (!response.ok) throw new Error(`There is no sound called ${sound}`);
        const buffer = await this.#context.decodeAudioData(await response.arrayBuffer());
        this.#buffers.set(sound, buffer);
      })
      // A park without one of its sounds is still a good park.
      .catch(() => this.#buffers.set(sound, 'failed'));
    return undefined;
  }
}
