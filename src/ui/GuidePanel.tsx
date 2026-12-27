import { useEffect } from 'react';
import type { ReactNode } from 'react';
import { useGame } from '../stores/game.ts';
import { GUIDE_STEPS, useGuide } from '../stores/guide.ts';
import type { GuideStep } from '../stores/guide.ts';
import { useInput } from '../stores/input.ts';
import { Keys } from './Keys.tsx';

interface Words {
  readonly title: string;
  readonly text: ReactNode;
  /** What to do with a finger, where that is different. */
  readonly touch?: string;
  /** The same with keys. Everything in the panels can also be reached with Tab. */
  readonly keys: ReactNode;
}

const ARROWS = <Keys of={['cursorUp', 'cursorDown', 'cursorLeft', 'cursorRight']} />;

const WORDS: Readonly<Record<GuideStep, Words>> = {
  path: {
    title: 'Lay a path',
    text: 'Choose Path at the bottom. Then drag from the gate into the park.',
    keys: (
      <>
        Move with {ARROWS}. Press <Keys of="act" /> at each end.
      </>
    ),
  },
  ride: {
    title: 'Build a Ride',
    text: 'Choose Rides, then pick one. Click on the grass beside your path. Green means that it fits.',
    touch:
      'Choose Rides, then pick one. Drag it onto the grass beside your path, and press Build here. Green means that it fits.',
    keys: (
      <>
        Move with {ARROWS}, turn with <Keys of="rotate" />, build with <Keys of="act" />.
      </>
    ),
  },
  join: {
    title: 'Join it to the path',
    text: 'Choose Queue line, and draw from the sign that says In to your path. Then choose Path, and do the same from the sign that says Out.',
    keys: (
      <>
        Press <Keys of="act" /> twice on one tile to lay just that tile.
      </>
    ),
  },
  'open-ride': {
    title: 'Open the Ride',
    text: 'Choose Select, and click on the Ride. Then press Open in its panel.',
    touch: 'Choose Select, and tap the Ride. Then press Open in its panel.',
    keys: (
      <>
        Put the cursor on the Ride and press <Keys of="act" />.
      </>
    ),
  },
  'open-park': {
    title: 'Open the park',
    text: 'Press Open park at the top. Visitors will come in at the gate.',
    keys: 'Tab reaches the button.',
  },
  stall: {
    title: 'Build a Stall',
    text: 'Visitors get hungry. Choose Stalls, pick one, and put it beside the path with its counter facing it.',
    touch:
      'Visitors get hungry. Choose Stalls, pick one, and put it beside the path with its counter facing it. Then press Build here.',
    keys: (
      <>
        Turn it with <Keys of="rotate" />, and build with <Keys of="act" />.
      </>
    ),
  },
  explore: {
    title: 'Walk into your park',
    text: 'Press Explore at the top. You are now in the park yourself.',
    keys: (
      <>
        Or press <Keys of="switchView" />.
      </>
    ),
  },
  queue: {
    title: 'Go to your Ride',
    text: 'Walk along the path to the queue line, and join it. Or go back to Build, select the Ride, and press Walk here.',
    keys: (
      <>
        Walk with <Keys of={['forward', 'left', 'back', 'right']} />, and join with{' '}
        <Keys of="use" />.
      </>
    ),
  },
  enjoy: {
    title: 'Wait for your turn',
    text: 'You will get on when a seat is free. Then look around and enjoy the ride.',
    keys: (
      <>
        <Keys of="camera" /> changes the camera.
      </>
    ),
  },
};

/** Teaches a new Player, one small job at a time. */
export function GuidePanel() {
  const { at, look, stop } = useGuide();
  const layout = useGame((state) => state.layout);
  const live = useGame((state) => state.live);
  const view = useGame((state) => state.view);
  const isTouch = useInput((state) => state.device === 'touch');
  const isShown = at !== undefined;
  useEffect(() => {
    if (isShown && layout && live) look({ layout, live, view });
  }, [isShown, at, layout, live, view, look]);
  if (!isShown) return null;
  const step = GUIDE_STEPS[at];
  const words = step && WORDS[step];
  return (
    <section className="card guide" aria-label="Guide">
      <div role="status">
        {words ? (
          <>
            <p className="help">
              Step {at + 1} of {GUIDE_STEPS.length}
            </p>
            <h2>{words.title}</h2>
            <p>{(isTouch && words.touch) || words.text}</p>
            {!isTouch && <p className="help">{words.keys}</p>}
          </>
        ) : (
          <>
            <h2>You know how to run a park</h2>
            <p>Build more Rides, look after your Visitors, and try a challenge. Have fun!</p>
          </>
        )}
      </div>
      <button type="button" className="small" onClick={stop}>
        {words ? 'Skip the guide' : 'Close the guide'}
      </button>
    </section>
  );
}
