import { actionForKey } from '../input/actions.ts';
import type { Action } from '../input/actions.ts';
import { Gestures } from '../input/gestures.ts';
import { sticks } from '../input/pad.ts';
import { letThumbGo, thumb } from '../input/thumb.ts';
import { useSettings } from '../stores/settings.ts';
import type { WalkInput } from './avatar.ts';
import { turn } from './follow-camera.ts';
import type { Look } from './follow-camera.ts';

/** How fast a stick that is pushed all the way turns the view, in mouse pixels each second. */
const LOOKING_PER_SECOND = 1300;
/** A finger has a small screen to work with, so it turns the view further than a mouse does. */
const LOOKING_PER_TOUCH = 2;

interface ControlEvents {
  /** Returns true if the key meant something, which stops the browser from acting on it. */
  onKey(event: KeyboardEvent): boolean;
  /** True while a click on the park should capture the mouse. */
  capturesMouse(): boolean;
  /** True while dragging over the park turns the view. */
  dragsToLook(pointerType: string): boolean;
  /** Two fingers have moved apart or together, by this share. */
  onPinch(spread: number): void;
}

/** Reads the keyboard, and the mouse in explore view. The drawing loop asks for it every frame. */
export class Controls {
  look: Look;
  readonly held = new Set<string>();
  readonly #listeners = new AbortController();
  readonly #surface: HTMLElement;
  readonly #gestures = new Gestures();
  #lastPointer = 'mouse';

  constructor(surface: HTMLElement, look: Look, events: ControlEvents) {
    this.#surface = surface;
    this.look = look;
    const { onKey, capturesMouse } = events;
    const { signal } = this.#listeners;

    window.addEventListener(
      'keydown',
      (event) => {
        // Chrome releases the mouse by itself. Asking as well makes every browser agree.
        if (event.code === 'Escape') this.releaseMouse();
        if (event.altKey || belongsToPage(event)) return;
        if (!event.ctrlKey && !event.metaKey) this.held.add(event.code);
        if (event.repeat && !event.code.startsWith('Arrow')) return;
        if (onKey(event)) event.preventDefault();
      },
      { signal },
    );
    window.addEventListener('keyup', (event) => this.held.delete(event.code), { signal });
    // Without these, a key let go in another window would keep the Avatar walking.
    window.addEventListener('blur', () => this.letGo(), { signal });
    document.addEventListener('visibilitychange', () => this.letGo(), { signal });

    surface.addEventListener(
      'click',
      () => {
        if (this.#lastPointer !== 'touch' && capturesMouse()) void this.#captureMouse();
      },
      { signal },
    );
    this.#followDrags(surface, events, signal);
    document.addEventListener(
      'mousemove',
      (event) => {
        if (document.pointerLockElement !== surface) return;
        this.turn(event.movementX, event.movementY);
      },
      { signal },
    );
  }

  get walking(): WalkInput {
    const held = this.actions('explore');
    const isHeld = (action: Action) => (held.has(action) ? 1 : 0);
    const { x, y } = sticks.walk;
    return {
      forward: isHeld('forward') - isHeld('back') - y - thumb.walk.y,
      right: isHeld('right') - isHeld('left') + x + thumb.walk.x,
    };
  }

  /** Turns the view with a finger, or with the mouse in photo mode. */
  #followDrags(
    surface: HTMLElement,
    { dragsToLook, onPinch }: ControlEvents,
    signal: AbortSignal,
  ): void {
    surface.addEventListener(
      'pointerdown',
      (event) => {
        this.#lastPointer = event.pointerType;
        if (!dragsToLook(event.pointerType)) return;
        this.#gestures.press(event.pointerId, event.clientX, event.clientY);
        surface.setPointerCapture(event.pointerId);
      },
      { signal },
    );
    surface.addEventListener(
      'pointermove',
      (event) => {
        const moved = this.#gestures.move(event.pointerId, event.clientX, event.clientY);
        if (!moved || !dragsToLook(event.pointerType)) return;
        const share = event.pointerType === 'touch' ? LOOKING_PER_TOUCH : 1;
        // The park follows the finger, as a picture would.
        this.look = turn(this.look, -moved.right * share, -moved.down * share);
        if (moved.spread !== 1) onPinch(moved.spread);
      },
      { signal },
    );
    const lift = ({ pointerId }: PointerEvent) => void this.#gestures.lift(pointerId);
    surface.addEventListener('pointerup', lift, { signal });
    surface.addEventListener('pointercancel', lift, { signal });
  }

  /** What the keys that are held down mean in this view. */
  actions(view: 'build' | 'explore'): ReadonlySet<Action> {
    const { keys } = useSettings.getState();
    const actions = new Set<Action>();
    for (const code of this.held) {
      const action = actionForKey(code, view, keys);
      if (action) actions.add(action);
    }
    return actions;
  }

  /** Turns the view with the right stick. */
  advance(seconds: number): void {
    const { x, y } = sticks.look;
    // Gentle near the middle, so that small movements can be exact.
    const pixels = Math.hypot(x, y) * LOOKING_PER_SECOND * seconds;
    if (pixels > 0) this.turn(x * pixels, y * pixels);
  }

  /** Turns the view by pixels of mouse movement. */
  turn(right: number, down: number): void {
    this.look = turn(this.look, right, useSettings.getState().invertLook ? -down : down);
  }

  letGo(): void {
    this.held.clear();
    this.#gestures.clear();
    letThumbGo();
  }

  releaseMouse(): void {
    if (document.pointerLockElement === this.#surface) document.exitPointerLock();
  }

  dispose(): void {
    this.releaseMouse();
    this.#listeners.abort();
  }

  async #captureMouse(): Promise<void> {
    try {
      await this.#surface.requestPointerLock();
    } catch {
      // Browsers refuse if the mouse was released a moment ago. The next click works.
    }
  }
}

/** Typing in a box, or pressing a button, must not move the Avatar or build anything. */
function belongsToPage({ target, code }: KeyboardEvent): boolean {
  if (!(target instanceof Element)) return false;
  if (target.closest('dialog, select, textarea') !== null) return true;
  const input = target.closest('input');
  if (input) {
    // Tick boxes, choices and sliders only need a few keys, so the rest still work the game.
    const isText = !['radio', 'checkbox', 'range'].includes(input.type);
    const isUsed = /^(Arrow|Page|Home|End|Space|Enter|Tab)/.test(code);
    return isText || isUsed;
  }
  const presses = ['Enter', 'Space', 'NumpadEnter'].includes(code);
  return presses && target.closest('button, summary, a') !== null;
}
