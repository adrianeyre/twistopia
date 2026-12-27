import { useEffect, useRef, useState } from 'react';
import { PHOTO } from '../explore/photo-camera.ts';
import { thumb } from '../input/thumb.ts';
import type { ParkSession } from '../session/park-session.ts';
import { useGame } from '../stores/game.ts';
import { useInput } from '../stores/input.ts';
import { Slider } from './fields.tsx';
import { Keys } from './Keys.tsx';

/** All that is on the screen in photo mode. None of it is in the picture. */
export function PhotoPanel({ session }: { readonly session: ParkSession }) {
  const isFrozen = useGame((state) => state.live?.speed === 'paused');
  const device = useInput((state) => state.device);
  const [degrees, setDegrees] = useState(() => session.photo?.fieldOfView ?? 60);
  const [isBusy, setBusy] = useState(false);
  const panel = useRef<HTMLElement>(null);
  useEffect(() => {
    panel.current?.focus();
    // The wheel, the keys and two fingers zoom as well, so the slider follows the camera.
    const timer = setInterval(() => {
      if (session.photo) setDegrees(session.photo.fieldOfView);
    }, 150);
    return () => clearInterval(timer);
  }, [session]);
  const take = async () => {
    setBusy(true);
    await session.takePhoto();
    setBusy(false);
  };
  return (
    <section
      ref={panel}
      tabIndex={-1}
      className="card photo-panel"
      aria-label="Photo mode"
      data-testid="photo"
    >
      <p className="help">
        {device === 'touch' ? (
          'Drag to look. Use the stick to move, and two fingers to zoom.'
        ) : device === 'gamepad' ? (
          'Left stick to move. Right stick to look.'
        ) : (
          <>
            Drag to look, scroll to zoom. <Keys of={['forward', 'left', 'back', 'right']} /> Move{' '}
            <Keys of={['turnLeft', 'turnRight']} /> Down and up
          </>
        )}
      </p>
      <div className="photo-tools">
        <Slider
          label="Zoom"
          text={`${(60 / degrees).toFixed(1)}×`}
          min={PHOTO.narrowest}
          max={PHOTO.widest}
          step={1}
          // To the right is closer.
          value={PHOTO.widest + PHOTO.narrowest - degrees}
          onChange={(value) => {
            const next = PHOTO.widest + PHOTO.narrowest - value;
            session.photo?.zoomTo(next);
            setDegrees(next);
          }}
        />
        <label className="tick">
          <input
            type="checkbox"
            checked={isFrozen}
            onChange={(event) => session.freeze(event.currentTarget.checked)}
          />
          Freeze the park
        </label>
        {device === 'touch' && (
          <div role="group" aria-label="Height" className="segments">
            <Held label="Down" onHeld={(isHeld) => (thumb.up = isHeld ? -1 : 0)} />
            <Held label="Up" onHeld={(isHeld) => (thumb.up = isHeld ? 1 : 0)} />
          </div>
        )}
      </div>
      <div className="row">
        <button type="button" className="primary" disabled={isBusy} onClick={() => void take()}>
          Take a picture <Keys of="act" />
        </button>
        <button type="button" onClick={() => session.endPhoto()}>
          Close {device === 'keyboard' && <kbd>Esc</kbd>}
        </button>
      </div>
      <p className="help">Pictures are saved to this device. Nothing is uploaded.</p>
    </section>
  );
}

/** A button that works for as long as it is held down. */
function Held({
  label,
  onHeld,
}: {
  readonly label: string;
  readonly onHeld: (isHeld: boolean) => void;
}) {
  const letGo = () => onHeld(false);
  return (
    <button
      type="button"
      onPointerDown={() => onHeld(true)}
      onPointerUp={letGo}
      onPointerLeave={letGo}
      onPointerCancel={letGo}
      onContextMenu={(event) => event.preventDefault()}
    >
      {label}
    </button>
  );
}
