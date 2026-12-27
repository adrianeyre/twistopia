import { CapsuleGeometry, CylinderGeometry, SphereGeometry } from 'three';
import { PAINT, bulb, lathe, rounded, sheet } from '../kit/fairground.ts';
import { COUNTER, menuBoard } from '../kit/kiosk.ts';
import { Part, pick, random } from '../kit/part.ts';
import type { Detail, ModelSource } from '../kit/part.ts';
import { spread } from '../kit/plants.ts';
import { bend, knob, plinth } from '../kit/stands.ts';
import { ringDoughnut } from '../kit/treats.ts';

/** A round kiosk under an iced dome, with a doughnut on top. */

const PINK = '#f08fb4';
const [WIDE, TOP] = [1.2, 2.3];
const GAP = 0.98;

/** How far down the dome the icing has run, at each angle. */
const drip = (angle: number) =>
  0.13 +
  0.09 * Math.sin(angle * 5 + 0.4) +
  0.07 * Math.sin(angle * 8 + 2) +
  0.05 * Math.sin(angle * 13);

function dome(part: Part, detail: Detail): void {
  const [radius, tall] = [1.42, 0.98];
  const cake = pick(detail, 40, 20, 10);
  part.add(
    'matte',
    lathe(
      [
        [radius - 0.06, TOP + 0.02],
        [radius, TOP + 0.1],
        [radius, TOP + 0.3],
        [radius - 0.03, TOP + 0.38],
        [radius * 0.8, TOP + 0.62],
      ],
      cake,
    ),
    { colour: '#dca055' },
  );
  part.add('matte', new CylinderGeometry(radius - 0.05, radius - 0.05, 0.03, cake), {
    at: [0, TOP + 0.03, 0],
    colour: '#f7ddb0',
  });
  // Icing, thick enough to have an edge, which runs down between the lamps.
  part.add(
    'gloss',
    sheet(pick(detail, 90, 40, 14), pick(detail, 14, 7, 3), (u, v) => {
      const angle = u * Math.PI * 2;
      const low = TOP + 0.4 - drip(angle);
      const height = low + (TOP + 0.3 + tall - low) * Math.sin((v * Math.PI) / 2);
      const above = Math.max(0, height - (TOP + 0.3)) / tall;
      const out = (radius + 0.05) * Math.sqrt(Math.max(0, 1 - above ** 2));
      const edge = v === 0 ? 0.035 : 0;
      return [Math.sin(angle) * (out - edge), height, Math.cos(angle) * (out - edge)];
    }),
    { colour: PINK },
  );
  if (detail === 2) return;
  const colours = ['#f4d13d', '#4db3d6', '#ffffff', '#e2483c', '#6dbb52'];
  for (let index = 0; index < pick(detail, 90, 34, 0); index++) {
    const angle = random() * Math.PI * 2;
    const above = spread(0.1, 0.85);
    const out = (radius + 0.055) * Math.sqrt(1 - above ** 2);
    part.add('gloss', new CapsuleGeometry(0.022, 0.1, 3, detail === 0 ? 7 : 4), {
      at: [Math.sin(angle) * out, TOP + 0.3 + tall * above, Math.cos(angle) * out],
      turn: [Math.PI / 2 - above * 1.3, angle, random() * Math.PI],
      colour: colours[index % colours.length] as string,
    });
  }
}

function shop(part: Part, detail: Detail): void {
  plinth(part, 1.42, '#d8cfc0', detail);
  bend(
    part,
    {
      material: 'gloss',
      colour: PAINT.white,
      radius: [WIDE, WIDE],
      from: 0.14,
      to: COUNTER - 0.02,
    },
    detail,
  );
  bend(
    part,
    {
      material: 'gloss',
      colour: '#f9d3e0',
      radius: [WIDE, WIDE],
      from: COUNTER,
      to: TOP,
      gap: GAP,
    },
    detail,
  );
  bend(
    part,
    {
      material: 'gloss',
      colour: PINK,
      radius: [WIDE + 0.04, WIDE + 0.04],
      from: TOP - 0.12,
      to: TOP + 0.06,
    },
    detail,
  );
  part.add(
    'wood',
    lathe(
      [
        [0, 0.15],
        [WIDE - 0.08, 0.15],
      ],
      pick(detail, 32, 16, 8),
    ),
    {
      colour: PAINT.pine,
    },
  );
  // The counter follows the wall round, and sticks out a little.
  bend(
    part,
    {
      material: 'wood',
      colour: PAINT.oak,
      radius: [WIDE + 0.2, WIDE + 0.2],
      from: COUNTER - 0.03,
      to: COUNTER + 0.03,
      thick: 0.5,
      only: GAP + 0.1,
    },
    detail,
  );
}

function stall(detail: Detail): Part {
  const part = new Part();
  shop(part, detail);
  dome(part, detail);
  if (detail < 2) {
    // White columns between raised pink panels.
    const panels = 11;
    for (let index = 0; index < panels; index++) {
      const angle = ((index + 0.5) / panels) * Math.PI * 2;
      part.add('gloss', rounded([0.46, 0.62, 0.03], 0.014, detail), {
        at: [Math.sin(angle) * (WIDE - 0.005), 0.58, Math.cos(angle) * (WIDE - 0.005)],
        turn: [0, angle, 0],
        colour: PINK,
      });
      bulb(
        part,
        [Math.sin(angle) * (WIDE + 0.08), TOP - 0.03, Math.cos(angle) * (WIDE + 0.08)],
        0.036,
        detail,
      );
    }
    for (const side of [-1, 1]) {
      const angle = side * GAP;
      part.add('gloss', new CylinderGeometry(0.055, 0.055, TOP - COUNTER, pick(detail, 16, 8, 0)), {
        at: [Math.sin(angle) * (WIDE - 0.02), (TOP + COUNTER) / 2, Math.cos(angle) * (WIDE - 0.02)],
        colour: PAINT.white,
      });
    }
    // Doughnuts on pegs along the back wall, and a tray of them in front.
    const icings = [PINK, '#6b3f26', '#fff3da', '#8fd0e6', '#f4c64a'];
    const small = pick(detail, 1, 2, 2) as Detail;
    for (let row = 0; row < 2; row++) {
      for (let index = 0; index < 6; index++) {
        const angle = Math.PI + (index - 2.5) * 0.24;
        part.join(ringDoughnut(icings[(index + row * 2) % icings.length] as string, small), {
          at: [Math.sin(angle) * 1.06, 1.5 + row * 0.38, Math.cos(angle) * 1.06],
          turn: [0, angle + Math.PI, 0],
          size: 2.5,
        });
      }
    }
    part.add('gloss', rounded([0.8, 0.03, 0.34], 0.012, detail), {
      at: [0.25, COUNTER + 0.05, 1.05],
      colour: PAINT.white,
    });
    for (let index = 0; index < 8; index++) {
      part.join(ringDoughnut(icings[(index * 3) % icings.length] as string, small), {
        at: [-0.02 + (index % 4) * 0.18, COUNTER + 0.1, 0.97 + Math.floor(index / 4) * 0.16],
        turn: [-Math.PI / 2, 0, 0],
        size: 1.5,
      });
    }
    // The machine that drops rings of batter into hot oil.
    part.add('metal', new CylinderGeometry(0.14, 0.05, 0.36, pick(detail, 20, 10, 0)), {
      at: [-0.5, COUNTER + 0.46, 0.85],
      colour: '#d6dcdf',
    });
    part.add('metal', rounded([0.36, 0.16, 0.36], 0.03, detail), {
      at: [-0.5, COUNTER + 0.11, 0.85],
      colour: '#c5ccd0',
    });
    part.add('metal', new CylinderGeometry(0.022, 0.022, 0.55, 8), {
      at: [-0.66, COUNTER + 0.35, 0.78],
      colour: '#9aa3ab',
    });
    part.add('gloss', new SphereGeometry(0.05, 10, 8), {
      at: [-0.5, COUNTER + 0.68, 0.85],
      colour: PAINT.red,
    });
    menuBoard(part, [0.98, 1.72, 0.72], 0.9, detail);
  }
  // The sign: a doughnut as wide as a door, standing on a gold stem.
  part.add('gold', new CylinderGeometry(0.1, 0.26, 0.2, pick(detail, 20, 10, 6)), {
    at: [0, TOP + 1.27, 0],
    colour: PAINT.gold,
  });
  const giant = new Part();
  giant.join(ringDoughnut(PINK, detail), { size: 11.5 });
  giant.join(ringDoughnut(PINK, detail), { size: 11.4, turn: [0, Math.PI, 0] });
  part.join(giant, { at: [0, TOP + 1.93, 0] });
  knob(part, [0, TOP + 1.3, 0], 0.12, detail);
  return part;
}

export default {
  build: (detail) => ({ static: stall(detail) }),
  shading: 0.45,
} satisfies ModelSource;
