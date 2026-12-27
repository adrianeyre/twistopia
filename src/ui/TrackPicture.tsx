import { useMemo } from 'react';
import type { CoasterDesign } from '../simulation/building/objects.ts';
import { designTrack } from '../simulation/coaster/design.ts';
import type { Vector } from '../simulation/vector.ts';

const [WIDE, HIGH, MARGIN] = [240, 130, 10];
const POINTS = 170;
/** Looking down on the Coaster from one corner. */
const [TURN, TILT] = [0.6, 0.62];
const [ACROSS, IN] = [Math.cos(TURN), Math.sin(TURN)];

const project = ({ x, y, z }: Vector) => ({
  x: x * ACROSS - z * IN,
  y: (x * IN + z * ACROSS) * TILT - y * Math.sqrt(1 - TILT ** 2),
});

/**
 * A picture of a Coaster, worked out from its track. Nothing has to be saved for it, so it can
 * never be out of date.
 */
export function TrackPicture({
  design,
  colour,
}: {
  readonly design: Pick<CoasterDesign, 'pieces' | 'style'>;
  readonly colour: string;
}) {
  const { line, shadow, supports } = useMemo(() => {
    const { frames } = designTrack(design);
    const step = Math.max(1, Math.floor(frames.length / POINTS));
    const points = frames
      .filter((_, index) => index % step === 0 || index === frames.length - 1)
      .map(({ position }) => ({
        rail: project(position),
        foot: project({ ...position, y: 0 }),
      }));
    const all = points.flatMap(({ rail, foot }) => [rail, foot]);
    const [left, right] = [Math.min(...all.map(({ x }) => x)), Math.max(...all.map(({ x }) => x))];
    const [top, bottom] = [Math.min(...all.map(({ y }) => y)), Math.max(...all.map(({ y }) => y))];
    const size = Math.min(
      (WIDE - MARGIN * 2) / Math.max(1, right - left),
      (HIGH - MARGIN * 2) / Math.max(1, bottom - top),
    );
    const place = ({ x, y }: { x: number; y: number }) =>
      `${(WIDE / 2 + (x - (left + right) / 2) * size).toFixed(1)} ${(HIGH / 2 + (y - (top + bottom) / 2) * size).toFixed(1)}`;
    const path = (key: 'rail' | 'foot') =>
      points.map((point, index) => `${index === 0 ? 'M' : 'L'}${place(point[key])}`).join('');
    return {
      line: path('rail'),
      shadow: path('foot'),
      supports: points
        .filter((_, index) => index % 3 === 0)
        .map(({ rail, foot }) => `M${place(rail)}L${place(foot)}`)
        .join(''),
    };
  }, [design]);
  return (
    <svg className="track-picture" viewBox={`0 0 ${WIDE} ${HIGH}`} aria-hidden="true">
      <path d={shadow} stroke="#6f8a55" strokeWidth="4" opacity="0.45" />
      <path d={supports} stroke="#8b8478" strokeWidth="1" />
      <path d={line} stroke="#fffdf7" strokeWidth="5" />
      <path d={line} stroke={colour} strokeWidth="3" />
    </svg>
  );
}
