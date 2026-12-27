import { Vector3 } from 'three';
import { conditions } from '../rendering/conditions.ts';
import type { Snapshot } from '../simulation/snapshot.ts';
import { useCaptions } from '../stores/captions.ts';
import { useGame } from '../stores/game.ts';
import { hear } from './hearing.ts';
import type { Ears } from './hearing.ts';
import { Mixer } from './mixer.ts';
import { happenings, soundsOf } from './park-sounds.ts';

const UPDATES_PER_SECOND = 10;
const NOWHERE: Ears = { position: { x: 0, y: 0, z: 0 }, right: { x: 1, y: 0, z: 0 } };

/**
 * Listens to the park for as long as the page is open. Nothing plays before the Player has first
 * clicked or pressed something. Returns a function that stops.
 */
export function followSound(): () => void {
  let mixer: Mixer | undefined;
  let before: { session: unknown; snapshot: Snapshot } | undefined;
  let built: unknown;
  let bursts = conditions.bursts;
  const listeners = new AbortController();
  const { signal } = listeners;

  const wake = () => {
    try {
      mixer ??= new Mixer();
    } catch {
      // A computer with nothing to play sound on is no reason to stop the game.
    }
  };
  for (const kind of ['pointerdown', 'keydown'] as const) {
    window.addEventListener(kind, wake, { signal, capture: true });
  }
  document.addEventListener('visibilitychange', () => mixer?.rest(document.hidden), { signal });

  const listen = () => {
    if (document.hidden) return;
    const { session, layout } = useGame.getState();
    const snapshot = session?.view?.snapshot;
    mixer?.tune(session ? 'music-park' : 'music-title');
    if (!session || !layout || !snapshot) {
      mixer?.play([]);
      before = undefined;
      built = undefined;
      return;
    }
    const { camera } = session;
    const right = camera ? new Vector3(1, 0, 0).applyQuaternion(camera.rotation) : NOWHERE.right;
    const ears: Ears = { position: camera?.position ?? NOWHERE.position, right };
    mixer?.play(soundsOf(ears, layout.objects, snapshot, conditions));

    if (conditions.bursts !== bursts) {
      bursts = conditions.bursts;
      // Each one is a little different, and never loud.
      const strength = (0.16 + (bursts % 3) * 0.05) * (1 - conditions.indoors * 0.7);
      mixer?.once('firework', strength);
    }
    if (before?.session === session) {
      // Subtitles come even where there is no sound to go with them.
      for (const { sound, subtitle, at } of happenings(before.snapshot, snapshot, layout.objects)) {
        useCaptions.getState().show(subtitle);
        if (!sound) continue;
        // Bad news is always heard, but it is louder close by.
        const place = at && hear(ears, at, { key: sound, sound, strength: 1 });
        mixer?.once(sound, place ? 0.35 + place.strength * 0.6 : 0.7, place?.side);
      }
      if (built !== undefined && built !== layout.version) mixer?.once('build', 0.35);
    }
    built = layout.version;
    before = { session, snapshot };
  };
  const timer = setInterval(listen, 1000 / UPDATES_PER_SECOND);
  return () => {
    clearInterval(timer);
    listeners.abort();
    mixer?.dispose();
  };
}
