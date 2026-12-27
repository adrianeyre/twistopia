import { DocumentDialog } from './DocumentDialog.tsx';
import { Keys } from './Keys.tsx';
import { Link } from './Link.tsx';
import { ISSUES } from './links.ts';

/** What the game does for Players with different needs, and what it cannot do yet. */
export function AccessibilityDialog({ onClose }: { readonly onClose: () => void }) {
  return (
    <DocumentDialog title="Accessibility" onClose={onClose}>
      <p>
        The menus, panels and pages of Twistopia are built to meet the Web Content Accessibility
        Guidelines (WCAG) 2.2 at Level AA. Automated tests check them, with the Tab key and with
        large text. No person who uses a screen reader every day has tested the game yet, and the 3D
        view has limits, which are listed below.
      </p>
      <h3>What you can do</h3>
      <ul>
        <li>
          Play with the keyboard alone. Arrow keys move a building cursor, and <Keys of="act" />{' '}
          builds. All of the keys can be changed in the settings.
        </li>
        <li>Play with a gamepad, except for building.</li>
        <li>
          Play by touch. Buttons turn, tilt and zoom the view, for anybody who finds two fingers
          hard.
        </li>
        <li>Choose gentle games, which have no clock and slower targets.</li>
        <li>Make the text up to twice as large, in the settings or with your browser’s zoom.</li>
        <li>
          Turn off camera shake, and calm the camera on Rides. You can skip a ride at any time.
        </li>
        <li>Read subtitles for important sounds.</li>
        <li>Pause at any time. You can still build while the park is paused.</li>
      </ul>
      <h3>What the 3D view cannot do</h3>
      <ul>
        <li>
          A screen reader cannot read the 3D view. It hears where the building cursor is, what is
          under it, and whether something fits. It does not hear the whole layout of the park, or
          who is walking past.
        </li>
        <li>
          In explore view, there is no spoken help to find your way. Instead, select a Ride or a
          Stall in build view and press “Walk here”.
        </li>
        <li>A ride is something to look at. Only its speed, height and G-force are in words.</li>
        <li>
          Large text covers more of the 3D view. Close panels that you do not need to see more of
          the park.
        </li>
        <li>
          The colours inside the 3D view cannot be changed. Whatever they tell you is also in words
          or signs in the panels.
        </li>
        <li>
          Lamps are made to glow slowly and never to flash. Fireworks open no more than twice a
          second, and fade in place if you ask for less motion. Nobody has measured either. Take
          care on fast Rides at night if flashing lights affect you.
        </li>
      </ul>
      <h3>In Safari</h3>
      <p>
        To reach buttons with Tab, turn on “Press Tab to highlight each item on a web page” in
        Safari’s advanced settings.
      </p>
      <h3>Tell us about a problem</h3>
      <p>
        If something in the game is hard for you to use,{' '}
        <Link to={ISSUES}>open an issue on GitHub</Link> and say what you were doing, and which
        browser and assistive technology you use.
      </p>
    </DocumentDialog>
  );
}
