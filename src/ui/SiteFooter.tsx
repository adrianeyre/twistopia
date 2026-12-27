import { useState } from 'react';
import type { ReactNode } from 'react';
import { AccessibilityDialog } from './AccessibilityDialog.tsx';
import { ChangelogDialog } from './ChangelogDialog.tsx';
import { CookieDialog, DesignDialog, PrivacyDialog, TermsDialog } from './PolicyDialogs.tsx';

const ITEMS: readonly {
  readonly name: string;
  /** What it says, if that is not its name. */
  readonly words?: string;
  /** What a screen reader says, if that is more than the words. */
  readonly label?: string;
  readonly Dialog: (props: { readonly onClose: () => void }) => ReactNode;
}[] = [
  { name: 'Website design', Dialog: DesignDialog },
  {
    name: 'Changelog',
    words: `Version: ${__APP_VERSION__}`,
    label: `Version: ${__APP_VERSION__}, changelog`,
    Dialog: ChangelogDialog,
  },
  { name: 'Privacy Policy', Dialog: PrivacyDialog },
  { name: 'Terms and Conditions', Dialog: TermsDialog },
  { name: 'Cookie Policy', Dialog: CookieDialog },
  { name: 'Accessibility', Dialog: AccessibilityDialog },
];

/**
 * Stays at the bottom of the title screen, and is never there during a game. Each item opens a
 * dialog. The page above it scrolls by itself, so the footer never covers anything.
 */
export function SiteFooter() {
  const [open, setOpen] = useState<string>();
  const Dialog = ITEMS.find(({ name }) => name === open)?.Dialog;
  return (
    <footer className="site-footer">
      <nav aria-label="About Twistopia">
        <ul>
          {ITEMS.map(({ name, words, label }) => (
            <li key={name}>
              <button
                type="button"
                aria-haspopup="dialog"
                aria-label={label}
                onClick={() => setOpen(name)}
              >
                {words ?? name}
              </button>
            </li>
          ))}
        </ul>
      </nav>
      {Dialog && <Dialog onClose={() => setOpen(undefined)} />}
    </footer>
  );
}
