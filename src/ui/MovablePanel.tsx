import { useRef, useState } from 'react';
import type { CSSProperties, KeyboardEvent, PointerEvent, ReactNode } from 'react';
import { useGame } from '../stores/game.ts';
import { PANELS, usePanels } from '../stores/panels.ts';
import type { PanelName, PanelPlace } from '../stores/panels.ts';

interface MovablePanelProps {
  readonly name: PanelName;
  readonly className: string;
  readonly children: ReactNode;
  /** What it is for somebody who cannot see it, if it is more than a box. */
  readonly role?: 'navigation' | 'region';
}

/** How far one press of an arrow key moves a panel, as a share of the window. */
const NUDGE = 0.04;
const WAYS: Readonly<Record<string, readonly [number, number]>> = {
  ArrowLeft: [-1, 0],
  ArrowRight: [1, 0],
  ArrowUp: [0, -1],
  ArrowDown: [0, 1],
};

const share = (from: number, room: number) =>
  room > 0 ? Math.min(1, Math.max(0, from / room)) : 0;

/**
 * A group of buttons that the Player can drag about by its handle, or hide. It is laid out with
 * the others until it is moved, and then stays where it was put. The Panels dialog does the same
 * without dragging, and brings hidden ones back.
 */
export function MovablePanel({ name, className, children, role }: MovablePanelProps) {
  const isHidden = usePanels(({ hidden }) => hidden.includes(name));
  const kept = usePanels(({ places }) => places[name]);
  const { move, setHidden } = usePanels.getState();
  const panel = useRef<HTMLDivElement>(null);
  /** From the corner of the panel to the pointer. */
  const grip = useRef<{ readonly x: number; readonly y: number }>(undefined);
  // It is only written to storage when the Player lets go.
  const [dragged, setDragged] = useState<PanelPlace>();
  const place = dragged ?? kept;
  if (isHidden) return null;

  /** The place that has the panel's corner at a point in the window. */
  const placeAt = (left: number, top: number): PanelPlace | undefined => {
    if (!panel.current) return undefined;
    const { width, height } = panel.current.getBoundingClientRect();
    const { clientWidth, clientHeight } = document.documentElement;
    return { x: share(left, clientWidth - width), y: share(top, clientHeight - height) };
  };
  const follow = ({ clientX, clientY }: PointerEvent) =>
    grip.current && placeAt(clientX - grip.current.x, clientY - grip.current.y);
  const nudge = (event: KeyboardEvent) => {
    const way = WAYS[event.key];
    if (!way || !panel.current) return;
    // The arrow keys also move the camera and the Avatar.
    event.preventDefault();
    event.stopPropagation();
    const { left, top } = panel.current.getBoundingClientRect();
    const from = place ?? placeAt(left, top);
    if (from) move(name, { x: from.x + way[0] * NUDGE, y: from.y + way[1] * NUDGE });
  };
  const title = PANELS[name];
  return (
    <div
      ref={panel}
      className={`panel ${className}${place ? ' moved' : ''}`}
      data-panel={name}
      {...(role && { role, 'aria-label': title })}
      style={place && ({ '--x': place.x, '--y': place.y } as CSSProperties)}
    >
      <div className="panel-tools">
        <button
          type="button"
          className="quiet grip"
          aria-label={`Move ${title}`}
          title="Drag to move. The arrow keys work too"
          onPointerDown={(event) => {
            if (event.button !== 0 || !panel.current) return;
            event.currentTarget.setPointerCapture(event.pointerId);
            const { left, top } = panel.current.getBoundingClientRect();
            grip.current = { x: event.clientX - left, y: event.clientY - top };
          }}
          onPointerMove={(event) => {
            if (grip.current) setDragged(follow(event));
          }}
          onPointerUp={(event) => {
            // A press without a drag leaves it where it is.
            if (dragged) move(name, follow(event));
            grip.current = undefined;
            setDragged(undefined);
          }}
          onPointerCancel={() => {
            grip.current = undefined;
            setDragged(undefined);
          }}
          onKeyDown={nudge}
        >
          <svg viewBox="0 0 16 16" width="16" height="16" aria-hidden="true">
            <circle cx="5" cy="3" r="1.5" />
            <circle cx="11" cy="3" r="1.5" />
            <circle cx="5" cy="8" r="1.5" />
            <circle cx="11" cy="8" r="1.5" />
            <circle cx="5" cy="13" r="1.5" />
            <circle cx="11" cy="13" r="1.5" />
          </svg>
        </button>
        <button
          type="button"
          className="quiet hide"
          aria-label={`Hide ${title}`}
          title="Hide. The Panels button brings it back"
          onClick={() => {
            setHidden(name, true);
            // The button is gone, so the keyboard goes to what brings it back.
            document.querySelector<HTMLElement>('.panels-button')?.focus();
            useGame.getState().session?.announce(`${title} is hidden. Panels brings it back.`);
          }}
        >
          <svg viewBox="0 0 16 16" width="16" height="16" aria-hidden="true">
            <path d="M3 8h10" />
          </svg>
        </button>
      </div>
      {children}
    </div>
  );
}
