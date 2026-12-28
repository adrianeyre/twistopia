import { useEffect, useId, useRef, useState } from 'react';
import type { FormEvent, ReactNode } from 'react';

interface ModalProps {
  readonly title: string;
  /** What the cross, Escape and a gamepad's close button do. */
  readonly onClose: () => void;
  readonly children: ReactNode;
  /** The buttons along the bottom. The main one comes last, and is `primary`. */
  readonly footer: ReactNode;
  /** Makes it a form, which a `submit` button in the footer or Enter in a field sends. */
  readonly onSubmit?: () => void;
  /** Set for something long to read, so that the keyboard starts in the words and scrolls them. */
  readonly isDocument?: boolean;
}

const CONTROLS =
  'button:not(:disabled), input:not(:disabled), select:not(:disabled), textarea, summary, a[href]';

/**
 * Every dialog in the game is one of these, and they are all as wide as each other. The title and
 * the buttons stay where they are, and only what is between them scrolls. It is open for as long
 * as it is on the page. The browser keeps the focus inside.
 */
export function Modal({
  title,
  onClose,
  children,
  footer,
  onSubmit,
  isDocument = false,
}: ModalProps) {
  const dialog = useRef<HTMLDialogElement>(null);
  const body = useRef<HTMLDivElement>(null);
  const id = useId();
  const [needsFocus, setNeedsFocus] = useState(isDocument);

  useEffect(() => {
    const element = dialog.current;
    const before = document.activeElement;
    if (!element?.open) element?.showModal();
    // The cross comes first on the page, but nobody opens a dialog to close it.
    const first = isDocument
      ? body.current
      : (body.current?.querySelector<HTMLElement>(CONTROLS) ??
        element?.querySelector<HTMLElement>('.modal-footer .primary:not(:disabled)'));
    first?.focus();
    return () => {
      element?.close();
      if (before instanceof HTMLElement && before.isConnected) before.focus();
    };
  }, [isDocument]);

  useEffect(() => {
    const element = body.current;
    if (!element || isDocument) return undefined;
    // Without a control to go to, the keyboard could not scroll it in every browser.
    const look = () =>
      setNeedsFocus(
        element.scrollHeight > element.clientHeight + 1 && !element.querySelector(CONTROLS),
      );
    const sizes = new ResizeObserver(look);
    sizes.observe(element);
    const contents = new MutationObserver(look);
    contents.observe(element, { childList: true, subtree: true });
    return () => {
      sizes.disconnect();
      contents.disconnect();
    };
  }, [isDocument]);

  const parts = (
    <>
      <div className="modal-header">
        <h2 id={id}>{title}</h2>
        <button type="button" className="quiet cross" aria-label="Close" onClick={onClose}>
          <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true">
            <path d="M5 5l14 14M19 5L5 19" />
          </svg>
        </button>
      </div>
      <div
        ref={body}
        className="modal-body"
        {...(needsFocus && { role: 'region', 'aria-label': `${title}, text`, tabIndex: 0 })}
      >
        {children}
      </div>
      <div className="modal-footer">{footer}</div>
    </>
  );
  return (
    <dialog
      ref={dialog}
      aria-labelledby={id}
      onCancel={(event) => {
        // Escape. The page decides what closing means.
        event.preventDefault();
        onClose();
      }}
    >
      {onSubmit ? (
        <form
          className="modal"
          onSubmit={(event: FormEvent) => {
            event.preventDefault();
            onSubmit();
          }}
        >
          {parts}
        </form>
      ) : (
        <div className="modal">{parts}</div>
      )}
    </dialog>
  );
}

/** The one button of a dialog that has nothing to decide. */
export function Done({
  onClose,
  children = 'Done',
}: {
  readonly onClose: () => void;
  readonly children?: ReactNode;
}) {
  return (
    <button type="button" className="primary" onClick={onClose}>
      {children}
    </button>
  );
}
