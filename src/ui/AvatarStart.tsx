import { useRef, useState } from 'react';
import type { ParkSession } from '../session/park-session.ts';
import { useGame } from '../stores/game.ts';

/** Pixels that a pointer may wander during a click. */
const CLICK_SLACK = 5;

const Person = () => (
  <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true">
    <circle cx="12" cy="6.5" r="4" />
    <path d="M4.5 21.5c0-5 3.2-8.5 7.5-8.5s7.5 3.5 7.5 8.5z" />
  </svg>
);

/**
 * A little person to drag onto the map, which is where explore mode then starts. A press without a
 * drag picks the person up instead, for the keyboard and for anybody who would rather click twice.
 */
export function AvatarStart({ session }: { readonly session: ParkSession }) {
  const isHeld = useGame(({ tool }) => tool.kind === 'avatar');
  const [at, setAt] = useState<{ readonly x: number; readonly y: number }>();
  const start = useRef<{ x: number; y: number; isDrag: boolean }>(undefined);
  const wasDrag = useRef(false);
  const pick = (isPicked: boolean) =>
    useGame.setState({ tool: { kind: isPicked ? 'avatar' : 'select' }, editing: undefined });
  const end = () => {
    start.current = undefined;
    setAt(undefined);
  };
  return (
    <>
      <button
        type="button"
        className="avatar-start"
        aria-label="Choose where to start exploring"
        title="Drag this person onto the map to choose where to start exploring"
        aria-pressed={isHeld}
        onPointerDown={(event) => {
          if (event.button !== 0) return;
          event.currentTarget.setPointerCapture(event.pointerId);
          start.current = { x: event.clientX, y: event.clientY, isDrag: false };
          wasDrag.current = false;
        }}
        onPointerMove={({ clientX, clientY }) => {
          const { current } = start;
          if (!current) return;
          const moved = Math.hypot(clientX - current.x, clientY - current.y);
          if (!current.isDrag && moved <= CLICK_SLACK) return;
          if (!current.isDrag) pick(true);
          current.isDrag = wasDrag.current = true;
          setAt({ x: clientX, y: clientY });
          session.build.aim(clientX, clientY);
        }}
        onPointerUp={({ clientX, clientY }) => {
          if (start.current?.isDrag) {
            // Letting go over a panel puts the person back.
            const under = document.elementFromPoint(clientX, clientY);
            if (under?.closest('.card')) pick(false);
            else session.build.confirm();
          }
          end();
        }}
        onPointerCancel={() => {
          if (start.current?.isDrag) pick(false);
          end();
        }}
        onClick={({ detail }) => {
          // A drag ends with a click too. A click from the keyboard has no detail.
          if (detail === 0 || !wasDrag.current) pick(!isHeld);
          wasDrag.current = false;
        }}
      >
        <Person />
      </button>
      {at && (
        <span className="avatar-carried" style={{ left: at.x, top: at.y }} aria-hidden="true">
          <Person />
        </span>
      )}
    </>
  );
}
