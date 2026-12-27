import { useGame, tell } from '../stores/game.ts';
import { useInput } from '../stores/input.ts';
import type { Device } from '../stores/input.ts';
import { useSettings } from '../stores/settings.ts';
import { actionForButton, familyOf } from './actions.ts';
import type { Action } from './actions.ts';
import { moveFocus, pressFocused, scrollMenu, stepValue, closeMenu, openMenu } from './menus.ts';
import { CENTRED, withDeadZone } from './sticks.ts';
import type { Stick } from './sticks.ts';

/** Where the sticks are now, for walking and looking. The drawing loop reads this every frame. */
export const sticks: { walk: Stick; look: Stick } = { walk: CENTRED, look: CENTRED };

/** The walking stick, whatever is open. Mini-games are played in a dialog. */
export const rawStick = { x: 0, y: 0 };

const UP = 12;
const DOWN = 13;
const LEFT = 14;
const RIGHT = 15;
/** These two never change in menus, whatever they do in the park. */
const CONFIRM = 0;
const CANCEL = 1;
/** A held direction carries on through a menu, after a pause. */
const REPEAT_AFTER_SECONDS = 0.42;
const REPEAT_EVERY_SECONDS = 0.13;
const HELD_DOWN = 0.5;

let capture: ((button: number) => void) | undefined;
/** Gives the next button to `listener` instead of the game. Returns a function that stops. */
export function captureButton(listener: (button: number) => void): () => void {
  capture = listener;
  return () => {
    if (capture === listener) capture = undefined;
  };
}

function choosePad(): Gamepad | undefined {
  const pads = [...navigator.getGamepads()].filter((pad) => pad?.connected);
  return pads.find((pad) => pad?.mapping === 'standard') ?? pads[0] ?? undefined;
}

/**
 * Reads the gamepad for as long as one is connected. Browsers have no events for its buttons, so
 * this looks at them on every frame. Returns a function that stops.
 */
export function followGamepad(): () => void {
  const listeners = new AbortController();
  const { signal } = listeners;
  let before = new Set<number>();
  let held = { button: -1, seconds: 0 };
  let last = 0;
  let frame = 0;

  const read = (now: number) => {
    const seconds = Math.min(0.1, (now - last) / 1000);
    last = now;
    const pad = choosePad();
    if (!pad) {
      stop();
      return;
    }
    frame = requestAnimationFrame(read);
    if (document.hidden) return;
    const { stickDeadZone } = useSettings.getState();
    const [x = 0, y = 0, lookX = 0, lookY = 0] = pad.axes;
    const down = new Set<number>();
    pad.buttons.forEach(({ pressed, value }, index) => {
      if (pressed || value > HELD_DOWN) down.add(index);
    });
    const walk = withDeadZone(x, y, stickDeadZone);
    const look = withDeadZone(lookX, lookY, stickDeadZone);
    const isMoving = walk !== CENTRED || look !== CENTRED;
    if (isMoving || down.size > 0) noteDevice(pad);
    [rawStick.x, rawStick.y] = [walk.x, walk.y];
    const isMenu = openMenu() !== undefined;
    sticks.walk = isMenu ? CENTRED : walk;
    sticks.look = isMenu ? CENTRED : look;
    if (isMenu && look.y) scrollMenu(look.y * 900 * seconds);
    for (const button of down) if (!before.has(button)) press(button);
    before = down;
    repeat(down, seconds);
  };

  const repeat = (down: ReadonlySet<number>, seconds: number) => {
    const button = [UP, DOWN, LEFT, RIGHT].find((each) => down.has(each)) ?? -1;
    if (button !== held.button) held = { button, seconds: 0 };
    if (button < 0) return;
    held.seconds += seconds;
    if (held.seconds < REPEAT_AFTER_SECONDS) return;
    held.seconds -= REPEAT_EVERY_SECONDS;
    direct(button);
  };

  const stop = () => {
    cancelAnimationFrame(frame);
    frame = 0;
    before = new Set();
    sticks.walk = CENTRED;
    sticks.look = CENTRED;
    [rawStick.x, rawStick.y] = [0, 0];
  };
  const start = () => {
    if (frame !== 0) return;
    last = performance.now();
    frame = requestAnimationFrame(read);
  };

  window.addEventListener(
    'gamepadconnected',
    ({ gamepad }) => {
      useInput.setState({ hasGamepad: true, family: familyOf(gamepad.id) });
      if (useGame.getState().session) tell('The gamepad is connected.', 'news');
      start();
    },
    { signal },
  );
  window.addEventListener(
    'gamepaddisconnected',
    () => {
      if (choosePad()) return;
      const wasUsed = useInput.getState().device === 'gamepad';
      stop();
      setDevice('keyboard');
      useInput.setState({ hasGamepad: false });
      if (wasUsed && useGame.getState().session) {
        tell('The gamepad has gone. You can carry on with the keyboard, or connect it again.');
      }
    },
    { signal },
  );
  window.addEventListener(
    'keydown',
    ({ target }) => {
      // Typing on the keyboard of a phone is still touch.
      const isTyping = target instanceof HTMLInputElement;
      if (!isTyping || useInput.getState().device !== 'touch') setDevice('keyboard');
    },
    { signal, capture: true },
  );
  window.addEventListener(
    'pointerdown',
    ({ pointerType }) => setDevice(pointerType === 'touch' ? 'touch' : 'keyboard'),
    { signal, capture: true },
  );
  document.documentElement.dataset.device = useInput.getState().device;
  // One that was connected before the page opened has no event in some browsers.
  if (choosePad()) start();
  return () => {
    stop();
    listeners.abort();
  };
}

function setDevice(device: Device): void {
  if (useInput.getState().device === device) return;
  useInput.setState({ device });
  // The style sheet shows the focus more strongly for a gamepad, which has no pointer.
  document.documentElement.dataset.device = device;
}

function noteDevice(pad: Gamepad): void {
  setDevice('gamepad');
  const { hasGamepad, family } = useInput.getState();
  const now = familyOf(pad.id);
  if (!hasGamepad || family !== now) useInput.setState({ hasGamepad: true, family: now });
}

function direct(button: number): void {
  if (button === LEFT || button === RIGHT) {
    const step = button === RIGHT ? 1 : -1;
    if (!stepValue(step)) moveFocus(step);
  } else moveFocus(button === DOWN ? 1 : -1);
}

function press(button: number): void {
  if (capture) {
    capture(button);
    return;
  }
  if (button >= UP && button <= RIGHT) {
    direct(button);
    return;
  }
  // A button of the HUD that the D-pad has moved to comes before whatever the Avatar is beside.
  if (button === CONFIRM && pressFocused()) return;
  if (button === CANCEL && closeMenu()) return;
  if (openMenu()) return;
  const action: Action | undefined = actionForButton(button, useSettings.getState().buttons);
  if (action) useGame.getState().session?.act(action);
}
