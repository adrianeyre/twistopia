/** Moves through menus with a gamepad, using the same focus as the keyboard. */

const CONTROLS =
  'button:not(:disabled), input:not(:disabled), select:not(:disabled), textarea, summary, a[href]';

/** The dialog in front, if there is one. */
export const openMenu = (): HTMLDialogElement | undefined =>
  [...document.querySelectorAll<HTMLDialogElement>('dialog[open]')].at(-1);

const focused = (): HTMLElement | undefined => {
  const { activeElement } = document;
  return activeElement instanceof HTMLElement && activeElement !== document.body
    ? activeElement
    : undefined;
};

function controls(): HTMLElement[] {
  const area = openMenu() ?? document.querySelector('.hud, .title') ?? document.body;
  return [...area.querySelectorAll<HTMLElement>(CONTROLS)].filter(
    (element) => element.getClientRects().length > 0,
  );
}

/** Goes to the next control, or the one before. The last leads round to the first. */
export function moveFocus(step: 1 | -1): void {
  const all = controls();
  if (all.length === 0) return;
  const now = focused();
  const at = now ? all.indexOf(now) : -1;
  const next = at < 0 ? (step > 0 ? 0 : all.length - 1) : (at + step + all.length) % all.length;
  const element = all[next];
  element?.focus();
  element?.scrollIntoView({ block: 'nearest' });
}

/** Presses whatever has the focus. Returns false if nothing has. */
export function pressFocused(): boolean {
  const element = focused();
  const menu = openMenu();
  if (!element || element === menu) {
    if (!menu) return false;
    moveFocus(1);
    return true;
  }
  if (!element.matches(CONTROLS)) return menu !== undefined;
  element.click();
  return true;
}

/** Closes the dialog in front, or lets go of the HUD. Returns false if there was nothing to do. */
export function closeMenu(): boolean {
  const menu = openMenu();
  if (menu) {
    // The same event as Escape, so each dialog decides for itself what closing means.
    menu.dispatchEvent(new Event('cancel', { cancelable: true }));
    return true;
  }
  const element = focused();
  element?.blur();
  return element !== undefined;
}

/** Moves a slider or a list by one step. Returns false if the focus is on something else. */
export function stepValue(step: 1 | -1): boolean {
  const element = focused();
  if (element instanceof HTMLInputElement && element.type === 'range') {
    if (step > 0) element.stepUp();
    else element.stepDown();
    element.dispatchEvent(new Event('input', { bubbles: true }));
    return true;
  }
  if (element instanceof HTMLSelectElement) {
    const next = element.selectedIndex + step;
    if (next < 0 || next >= element.options.length) return true;
    element.selectedIndex = next;
    element.dispatchEvent(new Event('change', { bubbles: true }));
    return true;
  }
  return false;
}

export function scrollMenu(pixels: number): void {
  const menu = openMenu();
  // The title and the buttons of a dialog stay where they are.
  menu?.querySelector('.modal-body')?.scrollBy({ top: pixels });
}
