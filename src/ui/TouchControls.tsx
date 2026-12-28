import { useEffect, useRef, useState } from 'react';
import type { PointerEvent } from 'react';
import { letThumbGo, thumb } from '../input/thumb.ts';
import type { ParkSession } from '../session/park-session.ts';
import { MovablePanel } from './MovablePanel.tsx';
import { useInput } from '../stores/input.ts';

/** How far the knob goes from the middle, in pixels. */
const REACH = 44;
/** A share of that which does nothing, so that a resting thumb stays still. */
const DEAD = 0.18;

/** A stick for the left thumb, to walk, steer and move the camera of photo mode. */
export function TouchStick() {
  const isTouch = useInput((state) => state.device === 'touch');
  const [knob, setKnob] = useState({ x: 0, y: 0 });
  const held = useRef<number | undefined>(undefined);
  useEffect(() => letThumbGo, []);
  if (!isTouch) return null;
  const follow = (event: PointerEvent<HTMLDivElement>) => {
    const { left, top, width, height } = event.currentTarget.getBoundingClientRect();
    const [x, y] = [event.clientX - left - width / 2, event.clientY - top - height / 2];
    const away = Math.hypot(x, y);
    const share = Math.min(1, away / REACH);
    const [across, down] = away > 0 ? [x / away, y / away] : [0, 0];
    const strength = share < DEAD ? 0 : share;
    thumb.walk = { x: across * strength, y: down * strength };
    setKnob({ x: across * share * REACH, y: down * share * REACH });
  };
  const letGo = () => {
    held.current = undefined;
    thumb.walk = { x: 0, y: 0 };
    setKnob({ x: 0, y: 0 });
  };
  return (
    <div
      className="thumb-stick"
      data-testid="stick"
      // Everything that it does can also be done with a keyboard, which screen readers use.
      aria-hidden="true"
      onPointerDown={(event) => {
        if (held.current !== undefined) return;
        held.current = event.pointerId;
        event.currentTarget.setPointerCapture(event.pointerId);
        follow(event);
      }}
      onPointerMove={(event) => {
        if (held.current === event.pointerId) follow(event);
      }}
      onPointerUp={letGo}
      onPointerCancel={letGo}
      onContextMenu={(event) => event.preventDefault()}
    >
      <span style={{ transform: `translate(${knob.x}px, ${knob.y}px)` }} />
    </div>
  );
}

/** Buttons for the camera of build view, for anybody who finds two fingers hard. */
export function TouchCamera({ session }: { readonly session: ParkSession }) {
  const isTouch = useInput((state) => state.device === 'touch');
  if (!isTouch) return null;
  const { build } = session;
  const buttons = [
    ['Turn left', '↺', () => build.nudge(-1, 0)],
    ['Turn right', '↻', () => build.nudge(1, 0)],
    ['Look from higher', '⤒', () => build.nudge(0, 1)],
    ['Look from lower', '⤓', () => build.nudge(0, -1)],
    ['Zoom in', '+', () => build.camera.zoom(-260)],
    ['Zoom out', '−', () => build.camera.zoom(260)],
  ] as const;
  return (
    <MovablePanel name="camera" className="card touch-camera" role="region">
      {buttons.map(([label, sign, press]) => (
        <button key={label} type="button" aria-label={label} onClick={press}>
          <span aria-hidden="true">{sign}</span>
        </button>
      ))}
    </MovablePanel>
  );
}
