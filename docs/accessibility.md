# Accessibility

The menus, panels and pages of Twistopia are built to meet the [Web Content Accessibility Guidelines (WCAG) 2.2](https://www.w3.org/TR/WCAG22/) at **Level AA**. **Accessibility** in the footer of the title screen says what the game does for different Players, and what its 3D view cannot do.

## What the game does

- Everything can be played with the keyboard alone, and every key can be changed. A gamepad works everywhere but in building.
- The menus have a light and a dark mode, and follow the device until you choose one in the settings. Each of the six theme colours meets the same standard for contrast in both.
- Text can be made twice as large in the settings, and the browser's own zoom works up to 400%.
- Camera shake and movement can be turned down. The game starts with what your device asks for.
- Important sounds have subtitles, and the park can be paused at any time.
- Wherever the keyboard is, it is easy to see. The footer never covers it.

## What it cannot do

A screen reader cannot read the 3D view. It hears where the building cursor is, what is under it, and whether something fits, but not the whole layout of the park. No person who uses a screen reader every day has tested the game yet.

## How it is checked

`tests/e2e/accessibility.spec.ts` opens every menu, panel and dialog in three browsers. On each one it:

- runs [axe](https://github.com/dequelabs/axe-core) with its rules for WCAG 2.0, 2.1 and 2.2 at levels A and AA
- presses Tab through every control, and checks that each is reached, in order, and can be seen
- makes the text twice as large, and checks that nothing is lost, cut off or covered

It also opens the title screen and its dialogs in a window 320 pixels wide, which is what 400% zoom gives, and measures the size of the footer's buttons. Automated tests cannot find every problem. If you find one, please [open an issue](https://github.com/adrianeyre/twistopia/issues).

## Browsers

The game needs a current version of Chrome, Edge, Firefox or Safari, with WebGL 2. It has been tested on desktop computers, and with touch in a browser that behaves like a phone, but its speed on real phones has not been measured yet. In Safari, turn on "Press Tab to highlight each item on a web page" in its advanced settings to reach buttons with Tab.

---

[Controls](controls.md) · [Back to the README](../README.md)
