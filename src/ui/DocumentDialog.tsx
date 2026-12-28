import type { ReactNode } from 'react';
import { Done, Modal } from './Modal.tsx';

interface DocumentDialogProps {
  readonly title: string;
  readonly onClose: () => void;
  readonly children: ReactNode;
}

/** A dialog that holds something long to read. Reading starts at the top. */
export function DocumentDialog({ title, onClose, children }: DocumentDialogProps) {
  return (
    <Modal title={title} onClose={onClose} footer={<Done onClose={onClose}>Close</Done>} isDocument>
      <div className="words">{children}</div>
    </Modal>
  );
}
