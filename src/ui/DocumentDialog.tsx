import { useEffect, useRef } from 'react';
import type { ReactNode } from 'react';
import { Modal } from './Modal.tsx';

interface DocumentDialogProps {
  readonly title: string;
  readonly onClose: () => void;
  readonly children: ReactNode;
}

/**
 * A dialog that holds something long to read. The words scroll by themselves, so the button to
 * close it is always in sight and never covers what has the focus. Reading starts at the top.
 */
export function DocumentDialog({ title, onClose, children }: DocumentDialogProps) {
  const words = useRef<HTMLDivElement>(null);
  useEffect(() => words.current?.focus(), []);
  return (
    <Modal title={title} onClose={onClose} className="document">
      {/* It takes the focus so that the arrow keys scroll it in every browser. */}
      <div ref={words} className="words" role="region" aria-label={`${title}, text`} tabIndex={0}>
        {children}
      </div>
      <button type="button" className="primary" onClick={onClose}>
        Close
      </button>
    </Modal>
  );
}
