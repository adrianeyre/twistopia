import { useEffect, useState } from 'react';
import type { Credits } from '../../scripts/credits.ts';
import { CreditsList } from './CreditsList.tsx';
import { Modal } from './Modal.tsx';

export function CreditsDialog({ onClose }: { readonly onClose: () => void }) {
  const [credits, setCredits] = useState<Credits | 'failed'>();
  useEffect(() => {
    // The licences are long, so only somebody who opens the credits downloads them.
    import('virtual:credits').then(
      (found) => setCredits(found.default),
      () => setCredits('failed'),
    );
  }, []);
  return (
    <Modal title="Credits" onClose={onClose} wide>
      {credits === undefined && <p role="status">Opening the credits…</p>}
      {credits === 'failed' && (
        <p role="alert">The credits could not be loaded. Check your connection, then try again.</p>
      )}
      {typeof credits === 'object' && <CreditsList {...credits} />}
      <button type="button" className="primary" onClick={onClose}>
        Close
      </button>
    </Modal>
  );
}
