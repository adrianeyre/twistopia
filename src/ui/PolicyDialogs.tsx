import { DocumentDialog } from './DocumentDialog.tsx';
import { Link } from './Link.tsx';
import { ISSUES, REPOSITORY } from './links.ts';

interface DialogProps {
  readonly onClose: () => void;
}

const UPDATED = 'Last updated: December 2026';
const GITHUB_PRIVACY =
  'https://docs.github.com/en/site-policy/privacy-policies/github-general-privacy-statement';

export function DesignDialog({ onClose }: DialogProps) {
  return (
    <DocumentDialog title="Website design" onClose={onClose}>
      <p>
        Twistopia, its website, models, sounds and music are designed and built by{' '}
        <Link to="https://github.com/adrianeyre">Adrian Eyre</Link>.
      </p>
      <p>
        It is made with TypeScript, React and three.js. Every 3D model is drawn by the project’s own
        code. The <Link to={REPOSITORY}>source is on GitHub</Link> to read, and the credits on the
        title screen name every library that the game is built with.
      </p>
      <p>
        Have you found a mistake, or thought of something better?{' '}
        <Link to={ISSUES}>Open an issue on GitHub</Link>.
      </p>
    </DocumentDialog>
  );
}

export function PrivacyDialog({ onClose }: DialogProps) {
  return (
    <DocumentDialog title="Privacy Policy" onClose={onClose}>
      <p className="help">{UPDATED}</p>
      <h3>What Twistopia collects</h3>
      <p>
        Nothing. There are no accounts, no analytics, no tracking and no advertising. The game never
        sends your parks, your settings or how you play to anybody.
      </p>
      <h3>What stays in your browser</h3>
      <p>
        Your parks, Blueprints and settings are kept in this browser, on this device, and only the
        game can read them. The Cookie Policy lists each one. A park leaves your browser only if you
        export it, as a file that you choose what to do with. The same is true of the pictures that
        you take.
      </p>
      <h3>Who else is involved</h3>
      <ul>
        <li>
          <strong>GitHub</strong> hosts the game on GitHub Pages. Like any web host, it receives
          your IP address and what your browser asks for, and may keep them in its logs for
          security. Its <Link to={GITHUB_PRIVACY}>General Privacy Statement</Link> explains this.
        </li>
        <li>
          <strong>Links</strong> to GitHub and other sites leave the game. Those sites have privacy
          policies of their own.
        </li>
      </ul>
      <p>The game itself asks no other site for anything, and its security policy blocks it.</p>
      <h3>Your rights</h3>
      <p>
        There is nothing about you for us to show, correct or delete. To delete what is in your
        browser, delete your parks on the title screen, or clear this site’s data in your browser.
        To ask a question, <Link to={ISSUES}>open an issue on GitHub</Link>. Issues are public, so
        do not put anything private in one.
      </p>
    </DocumentDialog>
  );
}

export function TermsDialog({ onClose }: DialogProps) {
  return (
    <DocumentDialog title="Terms and Conditions" onClose={onClose}>
      <p className="help">{UPDATED}</p>
      <h3>Playing the game</h3>
      <p>
        Twistopia is free to play here, for as long as it is on this website. By playing it, you
        agree to these terms.
      </p>
      <h3>Who owns it</h3>
      <p>
        The code, models, sounds, pictures and text belong to Adrian Eyre. All rights are reserved.
        You may play the game and read its source, but you may not copy, change, publish or sell
        either without written permission. The{' '}
        <Link to={`${REPOSITORY}/blob/main/LICENSE`}>licence</Link> has the exact words. Libraries
        by other people keep their own licences, which the credits list.
      </p>
      <h3>Your parks</h3>
      <p>
        Parks are kept only in your browser. Clearing its data deletes them, and nobody can get them
        back, so export the ones that you want to keep.
      </p>
      <h3>No warranty</h3>
      <p>
        The game is provided as it is, without a warranty of any kind. As far as the law allows,
        Adrian Eyre is not liable for any loss that comes from playing it, including lost parks.
        Nothing here takes away rights that the law gives you.
      </p>
      <h3>Changes</h3>
      <p>These terms may change with the game. The date at the top says when they last did.</p>
    </DocumentDialog>
  );
}

const STORED = [
  {
    name: 'twistopia',
    kind: 'IndexedDB',
    purpose: 'Your parks, their saves from earlier months, and your own Blueprints.',
  },
  {
    name: 'twistopia-settings',
    kind: 'Local storage',
    purpose: 'Your choices in the settings, such as text size, sound and controls.',
  },
  {
    name: 'twistopia-progress',
    kind: 'Local storage',
    purpose: 'Which challenges you have won, and how quickly.',
  },
  {
    name: 'twistopia-scores',
    kind: 'Local storage',
    purpose: 'Your best scores in the games.',
  },
  {
    name: 'twistopia-guide',
    kind: 'Local storage',
    purpose: 'Whether you have seen the guide for new Players.',
  },
  {
    name: 'twistopia-backups',
    kind: 'Local storage',
    purpose: 'When to remind you to export a park.',
  },
] as const;

export function CookieDialog({ onClose }: DialogProps) {
  return (
    <DocumentDialog title="Cookie Policy" onClose={onClose}>
      <p className="help">{UPDATED}</p>
      <h3>No cookies</h3>
      <p>
        Twistopia sets no cookies. It keeps a few things in your browser’s own storage, which the
        game needs to save your parks and remember your choices. None of it is used to follow you,
        and none of it is sent anywhere, so there is no banner to accept.
      </p>
      <h3>What is stored</h3>
      <ul className="stored">
        {STORED.map(({ name, kind, purpose }) => (
          <li key={name}>
            <code>{name}</code> ({kind}). {purpose}
          </li>
        ))}
      </ul>
      <p>Each stays until you clear it.</p>
      <h3>Removing it</h3>
      <p>
        Clear this site’s data in your browser’s settings. This deletes your parks too, so export
        the ones that you want to keep first.
      </p>
    </DocumentDialog>
  );
}
