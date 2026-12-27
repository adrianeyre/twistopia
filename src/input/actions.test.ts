import { describe, expect, it } from 'vitest';
import {
  ACTION_NAMES,
  PAD_ACTIONS,
  actionForButton,
  actionForKey,
  buttonClash,
  buttonFor,
  buttonName,
  canBind,
  familyOf,
  keyClash,
  keyFor,
  keyName,
} from './actions.ts';
import { CENTRED, withDeadZone } from './sticks.ts';

describe('controls', () => {
  it('start without any clash', () => {
    for (const action of ACTION_NAMES)
      expect(keyClash(action, keyFor(action, {}), {})).toBe(undefined);
    for (const action of PAD_ACTIONS) {
      expect(buttonClash(action, buttonFor(action, {}) as number, {})).toBe(undefined);
    }
  });

  it('only use keys that can be chosen again', () => {
    for (const action of ACTION_NAMES) expect(canBind(keyFor(action, {}))).toBe(true);
    for (const code of ['Escape', 'Tab', 'ShiftLeft', 'F5', '']) expect(canBind(code)).toBe(false);
  });

  it('mean different things in each view', () => {
    expect(actionForKey('KeyE', 'explore', {})).toBe('use');
    expect(actionForKey('KeyE', 'build', {})).toBe('turnRight');
    expect(actionForKey('KeyV', 'build', {})).toBe('switchView');
    expect(actionForKey('ArrowUp', 'explore', {})).toBe('forward');
  });

  it('follow the changes of the Player, and leave the old key free', () => {
    const changes = { use: 'KeyZ' };
    expect(actionForKey('KeyZ', 'explore', changes)).toBe('use');
    expect(actionForKey('KeyE', 'explore', changes)).toBe(undefined);
    expect(actionForButton(6, { camera: 6 })).toBe('camera');
    expect(actionForButton(3, { camera: 6 })).toBe(undefined);
  });

  it('warn about a clash in the same view only', () => {
    expect(keyClash('use', 'KeyC', {})).toBe('camera');
    expect(keyClash('use', 'KeyV', {})).toBe('switchView');
    expect(keyClash('use', 'KeyR', {})).toBe(undefined);
    expect(keyClash('switchView', 'KeyR', {})).toBe('rotate');
  });

  it('have names that are printed on the keys and buttons', () => {
    expect(['KeyW', 'Digit1', 'PageUp', 'Equal', 'Numpad7', 'Space'].map(keyName)).toEqual([
      'W',
      '1',
      'Page Up',
      '+',
      'Numpad 7',
      'Space',
    ]);
    expect(buttonName(0, familyOf('Xbox Wireless Controller (Vendor: 045e)'))).toBe('A');
    expect(buttonName(0, familyOf('Wireless Controller (Vendor: 054c Product: 0ce6)'))).toBe(
      'Cross',
    );
  });
});

describe('sticks', () => {
  it('ignore the dead zone, and start gently outside it', () => {
    expect(withDeadZone(0.1, 0.1, 0.15)).toBe(CENTRED);
    expect(withDeadZone(0.2, 0, 0.15).x).toBeCloseTo(0.0588, 3);
    expect(withDeadZone(0, -1, 0.15)).toEqual({ x: 0, y: -1 });
  });

  it('never go past their edge', () => {
    const { x, y } = withDeadZone(1, 1, 0.15);
    expect(Math.hypot(x, y)).toBeCloseTo(1);
  });
});
