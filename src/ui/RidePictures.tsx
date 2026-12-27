import { clearPictures, saveToDevice, usePictures } from '../stores/album.ts';
import { Modal } from './Modal.tsx';
import { useState } from 'react';

/** Says that there are pictures of the ride that has just ended, and shows them if asked. */
export function RidePictures() {
  const { ride, pictures, isReady } = usePictures();
  const [isOpen, setOpen] = useState(false);
  if (!isReady || pictures.length === 0) return null;
  const close = () => {
    setOpen(false);
    clearPictures();
  };
  const count = `${pictures.length} ${pictures.length === 1 ? 'picture' : 'pictures'}`;
  return (
    <>
      <div className="card bar-group ride-pictures" data-testid="ride-pictures">
        <p role="status">
          {count} of you on {ride}.
        </p>
        <button type="button" onClick={() => setOpen(true)}>
          Look at them
        </button>
        <button type="button" className="quiet" onClick={close}>
          No thanks
        </button>
      </div>
      {isOpen && (
        <Modal title={`You on ${ride ?? 'a Ride'}`} onClose={close} wide className="pictures">
          <ul className="album">
            {pictures.map(({ id, url, file, alt }, index) => (
              <li key={id}>
                <img src={url} alt={`${alt}, picture ${index + 1} of ${pictures.length}`} />
                <button type="button" onClick={() => saveToDevice(url, file)}>
                  Save picture {index + 1}
                </button>
              </li>
            ))}
          </ul>
          <p className="help">
            They are only on this device, and go when you close this unless you save them. You can
            turn them off in the settings.
          </p>
          <button type="button" className="primary" onClick={close}>
            Done
          </button>
        </Modal>
      )}
    </>
  );
}
