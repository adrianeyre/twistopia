import { Fragment } from 'react';
import { buttonFor, buttonName, keyFor, keyName } from '../input/actions.ts';
import type { Action } from '../input/actions.ts';
import { useInput } from '../stores/input.ts';
import { useSettings } from '../stores/settings.ts';

/** The keys, or the gamepad buttons, that do something now. It follows whatever the Player holds. */
export function Keys({ of }: { readonly of: Action | readonly Action[] }) {
  const keys = useSettings((state) => state.keys);
  const buttons = useSettings((state) => state.buttons);
  const device = useInput((state) => state.device);
  const family = useInput((state) => state.family);
  // There is nothing to press on a phone but the buttons themselves.
  if (device === 'touch') return null;
  const actions = typeof of === 'string' ? [of] : of;
  return actions.map((action, index) => {
    const button = buttonFor(action, buttons);
    const name =
      device === 'gamepad' && button !== undefined
        ? buttonName(button, family)
        : keyName(keyFor(action, keys));
    return (
      <Fragment key={action}>
        {index > 0 && ' '}
        <kbd>{name}</kbd>
      </Fragment>
    );
  });
}
