/** Everything that a key or a gamepad button can do, and which ones do it (issue #98). */

/** Where an action works. The same key can do different things in build and explore view. */
export type Scope = 'everywhere' | 'build' | 'explore';

interface ActionInfo {
  readonly label: string;
  readonly scope: Scope;
  /** A `KeyboardEvent.code`, so the controls sit in the same place on every keyboard layout. */
  readonly key: string;
  /** The number of a button on a standard gamepad. Building has no gamepad controls. */
  readonly button?: number;
}

export const ACTIONS = {
  switchView: { label: 'Switch view', scope: 'everywhere', key: 'KeyV', button: 8 },
  settings: { label: 'Settings', scope: 'everywhere', key: 'KeyO', button: 9 },
  report: { label: 'Income report', scope: 'everywhere', key: 'KeyI', button: 11 },
  pause: { label: 'Pause and carry on', scope: 'everywhere', key: 'KeyP', button: 10 },
  normal: { label: 'Normal speed', scope: 'everywhere', key: 'Digit1' },
  fast: { label: 'Fast', scope: 'everywhere', key: 'Digit2' },
  veryFast: { label: 'Very fast', scope: 'everywhere', key: 'Digit3' },
  photo: { label: 'Photo mode', scope: 'everywhere', key: 'KeyJ', button: 6 },
  forward: { label: 'Forward', scope: 'everywhere', key: 'KeyW' },
  back: { label: 'Back', scope: 'everywhere', key: 'KeyS' },
  left: { label: 'Left', scope: 'everywhere', key: 'KeyA' },
  right: { label: 'Right', scope: 'everywhere', key: 'KeyD' },

  use: { label: 'Queue, take an item, or leave a queue', scope: 'explore', key: 'KeyE', button: 0 },
  skip: { label: 'Skip the Ride', scope: 'explore', key: 'KeyK', button: 1 },
  camera: { label: 'Change camera', scope: 'explore', key: 'KeyC', button: 3 },
  seat: { label: 'Front or back seat', scope: 'explore', key: 'KeyQ', button: 4 },
  bite: { label: 'Eat or drink', scope: 'explore', key: 'KeyF', button: 2 },
  discard: { label: 'Throw away', scope: 'explore', key: 'KeyX', button: 5 },

  cursorUp: { label: 'Cursor up', scope: 'build', key: 'ArrowUp' },
  cursorDown: { label: 'Cursor down', scope: 'build', key: 'ArrowDown' },
  cursorLeft: { label: 'Cursor left', scope: 'build', key: 'ArrowLeft' },
  cursorRight: { label: 'Cursor right', scope: 'build', key: 'ArrowRight' },
  act: { label: 'Build or select', scope: 'build', key: 'Enter' },
  area: { label: 'Start to fill an area', scope: 'build', key: 'KeyB' },
  rotate: { label: 'Rotate', scope: 'build', key: 'KeyR' },
  higher: { label: 'Higher', scope: 'build', key: 'PageUp' },
  lower: { label: 'Lower', scope: 'build', key: 'PageDown' },
  move: { label: 'Move what is selected', scope: 'build', key: 'KeyM' },
  remove: { label: 'Delete what is selected', scope: 'build', key: 'Delete' },
  finish: { label: 'Finish a route', scope: 'build', key: 'KeyF' },
  turnLeft: { label: 'Turn the camera left', scope: 'build', key: 'KeyQ' },
  turnRight: { label: 'Turn the camera right', scope: 'build', key: 'KeyE' },
  tiltUp: { label: 'Tilt the camera up', scope: 'build', key: 'KeyT' },
  tiltDown: { label: 'Tilt the camera down', scope: 'build', key: 'KeyG' },
  zoomIn: { label: 'Zoom in', scope: 'build', key: 'Equal' },
  zoomOut: { label: 'Zoom out', scope: 'build', key: 'Minus' },
} as const satisfies Record<string, ActionInfo>;

export type Action = keyof typeof ACTIONS;
export const ACTION_NAMES = Object.keys(ACTIONS) as Action[];
export const isAction = (name: string): name is Action => Object.hasOwn(ACTIONS, name);

const infoOf = (action: Action): ActionInfo => ACTIONS[action];
export const labelOf = (action: Action): string => infoOf(action).label;
export const scopeOf = (action: Action): Scope => infoOf(action).scope;
/** The actions that a gamepad has a button for. */
export const PAD_ACTIONS = ACTION_NAMES.filter((action) => infoOf(action).button !== undefined);

/** Only what the Player has changed. Everything else keeps its first setting. */
export type KeyChanges = Readonly<Partial<Record<Action, string>>>;
export type ButtonChanges = Readonly<Partial<Record<Action, number>>>;

export const keyFor = (action: Action, changes: KeyChanges): string =>
  changes[action] ?? infoOf(action).key;
export const buttonFor = (action: Action, changes: ButtonChanges): number | undefined =>
  changes[action] ?? infoOf(action).button;

const overlaps = (one: Scope, other: Scope) =>
  one === other || one === 'everywhere' || other === 'everywhere';

/**
 * What the Player has chosen comes before what the game suggests, so that a new action in a later
 * version never takes a key or button that somebody already uses.
 */
const chosenFirst = (
  actions: readonly Action[],
  changes: Readonly<Partial<Record<Action, unknown>>>,
) => actions.find((action) => changes[action] !== undefined) ?? actions[0];

/** The action that a key means in one view. */
export function actionForKey(
  code: string,
  view: 'build' | 'explore',
  changes: KeyChanges,
): Action | undefined {
  const found = chosenFirst(
    ACTION_NAMES.filter(
      (action) => overlaps(scopeOf(action), view) && keyFor(action, changes) === code,
    ),
    changes,
  );
  // A second key for the same thing works for as long as nothing else has taken it.
  return found ?? SPARE_KEYS[view][code];
}

const SPARE_KEYS: Readonly<Record<'build' | 'explore', Readonly<Record<string, Action>>>> = {
  build: {
    NumpadEnter: 'act',
    NumpadAdd: 'zoomIn',
    NumpadSubtract: 'zoomOut',
    Backspace: 'remove',
  },
  explore: { ArrowUp: 'forward', ArrowDown: 'back', ArrowLeft: 'left', ArrowRight: 'right' },
};

export const actionForButton = (button: number, changes: ButtonChanges): Action | undefined =>
  chosenFirst(
    PAD_ACTIONS.filter((action) => buttonFor(action, changes) === button),
    changes,
  );

/** Another action that already uses this key where `action` would need it. */
export const keyClash = (action: Action, code: string, changes: KeyChanges): Action | undefined =>
  ACTION_NAMES.find(
    (other) =>
      other !== action &&
      overlaps(scopeOf(other), scopeOf(action)) &&
      keyFor(other, changes) === code,
  );
export const buttonClash = (
  action: Action,
  button: number,
  changes: ButtonChanges,
): Action | undefined =>
  PAD_ACTIONS.find((other) => other !== action && buttonFor(other, changes) === button);

/** Keys that menus and browsers need, so they always mean the same. */
const FIXED_KEYS =
  /^(Escape|Tab|(Shift|Control|Alt|Meta|OS)(Left|Right)?|F\d+|CapsLock|Unidentified|)$/;
export const canBind = (code: string): boolean => code.length <= 30 && !FIXED_KEYS.test(code);
/** The D-pad moves through menus, so it cannot be given to an action. */
export const canBindButton = (button: number): boolean =>
  Number.isInteger(button) && button >= 0 && button <= 11;

const NAMES: Readonly<Record<string, string>> = {
  ArrowUp: '↑',
  ArrowDown: '↓',
  ArrowLeft: '←',
  ArrowRight: '→',
  PageUp: 'Page Up',
  PageDown: 'Page Down',
  Equal: '+',
  Minus: '−',
  Comma: ',',
  Period: '.',
  Slash: '/',
  Backslash: '\\',
  Semicolon: ';',
  Quote: '’',
  Backquote: '`',
  BracketLeft: '[',
  BracketRight: ']',
};
/** What is printed on a key. */
export const keyName = (code: string): string =>
  NAMES[code] ?? code.replace(/^(Key|Digit)(?=.$)/, '').replace(/^Numpad/, 'Numpad ');

export type PadFamily = 'xbox' | 'playstation';
const SHARED_BUTTONS = [
  '',
  '',
  '',
  '',
  'L1',
  'R1',
  'L2',
  'R2',
  '',
  '',
  'Left stick',
  'Right stick',
];
const BUTTONS: Readonly<Record<PadFamily, readonly string[]>> = {
  xbox: ['A', 'B', 'X', 'Y', 'LB', 'RB', 'LT', 'RT', 'View', 'Menu'],
  playstation: [
    'Cross',
    'Circle',
    'Square',
    'Triangle',
    'L1',
    'R1',
    'L2',
    'R2',
    'Create',
    'Options',
  ],
};
export const buttonName = (button: number, family: PadFamily): string =>
  BUTTONS[family][button] ?? (SHARED_BUTTONS[button] || `Button ${button + 1}`);
/** Browsers name a gamepad in their own ways. Sony's maker number is 054c. */
export const familyOf = (id: string): PadFamily =>
  /054c|dualsense|dualshock|playstation/i.test(id) ? 'playstation' : 'xbox';
