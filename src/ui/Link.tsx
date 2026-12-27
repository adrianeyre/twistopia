import type { ReactNode } from 'react';

/** A link to another site. It opens in a new tab, so that nobody loses their place, and says so. */
export function Link({ to, children }: { readonly to: string; readonly children: ReactNode }) {
  return (
    <a href={to} target="_blank" rel="noreferrer">
      {children}
      <span className="visually-hidden"> (opens in a new tab)</span>
    </a>
  );
}
