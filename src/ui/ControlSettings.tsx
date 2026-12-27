import { useEffect, useState } from 'react';
import {
  ACTION_NAMES,
  PAD_ACTIONS,
  buttonClash,
  buttonFor,
  buttonName,
  canBind,
  canBindButton,
  keyClash,
  keyFor,
  keyName,
  labelOf,
  scopeOf,
} from '../input/actions.ts';
import type { Action, Scope } from '../input/actions.ts';
import { captureButton } from '../input/pad.ts';
import { useInput } from '../stores/input.ts';
import { DEAD_ZONES, useSettings } from '../stores/settings.ts';
import { Slider } from './fields.tsx';

const SCOPES: readonly { readonly scope: Scope; readonly name: string }[] = [
  { scope: 'everywhere', name: 'Everywhere' },
  { scope: 'build', name: 'Building' },
  { scope: 'explore', name: 'Exploring and riding' },
];

/** The choice being made, and the clash that the Player has to settle. */
interface Asking {
  readonly device: 'keyboard' | 'gamepad';
  readonly action: Action;
  readonly clash?: { readonly with: Action; readonly key: string; readonly button: number };
  readonly problem?: string;
}

/** Shows every control, and lets the Player change it. */
export function ControlSettings() {
  const { keys, buttons, invertLook, stickDeadZone, change } = useSettings();
  const family = useInput((state) => state.family);
  const [asking, setAsking] = useState<Asking>();
  const [said, setSaid] = useState('');
  const isListening = asking !== undefined && !asking.clash;

  const nameOf = (action: Action, device: Asking['device']) => {
    const button = buttonFor(action, buttons);
    return device === 'keyboard'
      ? keyName(keyFor(action, keys))
      : button === undefined
        ? 'None'
        : buttonName(button, family);
  };
  const finish = (action: Action, name: string) => {
    setAsking(undefined);
    setSaid(`${labelOf(action)} is now ${name}.`);
  };

  useEffect(() => {
    if (!isListening || !asking) return;
    const { action, device } = asking;
    const takeButton = (button: number) => {
      if (device !== 'gamepad') return;
      if (!canBindButton(button)) {
        setAsking({ device, action, problem: 'The D-pad always moves through menus.' });
        return;
      }
      const clash = buttonClash(action, button, buttons);
      if (clash) setAsking({ device, action, clash: { with: clash, key: '', button } });
      else {
        change({ buttons: { ...buttons, [action]: button } });
        finish(action, buttonName(button, family));
      }
    };
    const takeKey = (event: KeyboardEvent) => {
      // Escape gives up, and Tab moves on, as they do everywhere else.
      if (event.code === 'Escape' || event.code === 'Tab') {
        if (event.code === 'Escape') event.preventDefault();
        event.stopPropagation();
        setAsking(undefined);
        return;
      }
      if (device !== 'keyboard') return;
      event.preventDefault();
      event.stopPropagation();
      const { code } = event;
      if (!canBind(code)) {
        setAsking({ device, action, problem: 'That key cannot be used. Try another.' });
        return;
      }
      const clash = keyClash(action, code, keys);
      if (clash) setAsking({ device, action, clash: { with: clash, key: code, button: -1 } });
      else {
        change({ keys: { ...keys, [action]: code } });
        finish(action, keyName(code));
      }
    };
    window.addEventListener('keydown', takeKey, { capture: true });
    const release = device === 'gamepad' ? captureButton(takeButton) : undefined;
    return () => {
      window.removeEventListener('keydown', takeKey, { capture: true });
      release?.();
    };
  }, [asking, isListening, keys, buttons, family, change]);

  /** Gives each of the two actions what the other one had. */
  const swap = () => {
    if (!asking?.clash) return;
    const { action, device, clash } = asking;
    if (device === 'keyboard') {
      const changed = { ...keys, [action]: clash.key, [clash.with]: keyFor(action, keys) };
      const third = keyClash(clash.with, changed[clash.with] ?? '', changed);
      if (third) {
        // The key it would get means something else there, so it cannot be a straight swap.
        setAsking({
          device,
          action,
          problem: `${labelOf(third)} needs ${nameOf(action, device)}. Try another key.`,
        });
        return;
      }
      change({ keys: changed });
      finish(action, keyName(clash.key));
    } else {
      const before = buttonFor(action, buttons) as number;
      change({ buttons: { ...buttons, [action]: clash.button, [clash.with]: before } });
      finish(action, buttonName(clash.button, family));
    }
  };

  const row = (action: Action, device: Asking['device']) => {
    const isAsked = asking?.action === action && asking.device === device;
    const label = labelOf(action);
    const now = nameOf(action, device);
    return (
      <li key={action}>
        <span>{label}</span>
        <button
          type="button"
          aria-label={`${label}: ${now}. Change`}
          onClick={() => {
            setSaid('');
            setAsking({ action, device });
          }}
        >
          {isAsked && isListening ? (
            device === 'keyboard' ? (
              'Press a key…'
            ) : (
              'Press a button…'
            )
          ) : (
            <kbd>{now}</kbd>
          )}
        </button>
        {isAsked && asking.problem && (
          <p className="warning" role="alert">
            <span aria-hidden="true">!</span> {asking.problem}
          </p>
        )}
        {isAsked && asking.clash && (
          <div className="warning" role="alert">
            <p>
              <span aria-hidden="true">!</span>{' '}
              {device === 'keyboard'
                ? keyName(asking.clash.key)
                : buttonName(asking.clash.button, family)}{' '}
              is already used for “{labelOf(asking.clash.with)}”.
            </p>
            <div className="row">
              <button type="button" className="small" onClick={swap}>
                Swap them
              </button>
              <button type="button" className="small" onClick={() => setAsking(undefined)}>
                Keep as it was
              </button>
            </div>
          </div>
        )}
      </li>
    );
  };

  return (
    <>
      <details>
        <summary>Keyboard and mouse</summary>
        <p className="help">
          Choose a control to change it. Arrow keys also walk, <kbd>Esc</kbd> stops a tool,{' '}
          <kbd>Ctrl</kbd> + <kbd>Z</kbd> undoes and <kbd>Ctrl</kbd> + <kbd>Y</kbd> does it again.
          With the mouse, drag to move the camera, drag with the right button to turn it, and use
          the wheel to zoom. Hold <kbd>Shift</kbd> to fill an area, or to start a row from the
          keyboard.
        </p>
        {SCOPES.map(({ scope, name }) => (
          <section key={scope} aria-label={name}>
            <h3>{name}</h3>
            <ul className="controls">
              {ACTION_NAMES.filter((action) => scopeOf(action) === scope).map((action) =>
                row(action, 'keyboard'),
              )}
            </ul>
          </section>
        ))}
        <button type="button" onClick={() => reset('keys')}>
          Reset keyboard controls
        </button>
      </details>
      <details>
        <summary>Gamepad</summary>
        <p className="help">
          The left stick walks and the right stick looks. The D-pad moves through menus, where{' '}
          {buttonName(0, family)} chooses and {buttonName(1, family)} closes. Building needs a mouse
          or a keyboard.
        </p>
        <ul className="controls">{PAD_ACTIONS.map((action) => row(action, 'gamepad'))}</ul>
        <Slider
          label="Stick dead zone"
          text={`${Math.round(stickDeadZone * 100)}%`}
          value={stickDeadZone}
          min={DEAD_ZONES.least}
          max={DEAD_ZONES.most}
          step={0.05}
          onChange={(value) => change({ stickDeadZone: value })}
        />
        <p className="help">Raise this if the view drifts while nobody touches the stick.</p>
        <button type="button" onClick={() => reset('buttons')}>
          Reset gamepad controls
        </button>
      </details>
      <label className="tick">
        <input
          type="checkbox"
          checked={invertLook}
          onChange={(event) => change({ invertLook: event.currentTarget.checked })}
        />
        Invert up and down when looking around
      </label>
      <p role="status" className="help">
        {said}
      </p>
    </>
  );

  function reset(which: 'keys' | 'buttons') {
    setAsking(undefined);
    change({ [which]: {} });
    setSaid(
      which === 'keys' ? 'The keyboard controls are reset.' : 'The gamepad controls are reset.',
    );
  }
}
