/** Coats for sculpted animals: which colour belongs at each place on the skin. */

const wave = (a: number): number => {
  const value = Math.sin(a) * 43758.5453;
  return value - Math.floor(value);
};

/** Dark patches with pale lines between them, as on a giraffe. `size` is metres across a patch. */
export function patches(
  size: number,
  patch: string,
  line: string,
  gap = 0.13,
): (x: number, y: number, z: number) => string {
  return (x, y, z) => {
    const place = [x / size, y / size, z / size] as const;
    const cell = place.map(Math.floor) as [number, number, number];
    let [first, second] = [9, 9];
    for (let i = -1; i <= 1; i++) {
      for (let j = -1; j <= 1; j++) {
        for (let k = -1; k <= 1; k++) {
          const own = [cell[0] + i, cell[1] + j, cell[2] + k] as const;
          const key = own[0] * 12.99 + own[1] * 78.23 + own[2] * 37.72;
          const away = Math.hypot(
            own[0] + wave(key) - place[0],
            own[1] + wave(key + 1.7) - place[1],
            own[2] + wave(key + 3.1) - place[2],
          );
          if (away < first) [first, second] = [away, first];
          else if (away < second) second = away;
        }
      }
    }
    return second - first < gap ? line : patch;
  };
}

/** Bands across a shape, along any direction. */
export const bands =
  (
    along: readonly [number, number, number],
    wide: number,
    colours: readonly string[],
  ): ((x: number, y: number, z: number) => string) =>
  (x, y, z) => {
    const place = Math.floor((x * along[0] + y * along[1] + z * along[2]) / wide);
    const count = colours.length;
    return colours[((place % count) + count) % count] as string;
  };
