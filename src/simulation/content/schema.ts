import { z } from '../zod.ts';

/**
 * The schema for every JSON definition. It runs in `pnpm run check`, not in the game, so the game
 * downloads no validation code. The game imports only the types.
 */

const id = z.string().regex(/^[a-z][a-z0-9-]*$/, 'use lower-case letters, numbers and hyphens');
const name = z.string().min(1).max(40);
const metres = z.number().finite();
const positive = z.number().positive();
/** Pennies, so that money is always a whole number. */
const pennies = z.int().nonnegative();
const tile = z.strictObject({ x: z.int(), z: z.int() });
const size = z.strictObject({ width: z.int().min(1).max(12), depth: z.int().min(1).max(12) });
/** From 0 to 10. */
const rating = z.number().min(0).max(10);

/** What Career needs before an item can be built. `start` means that it is there from day one. */
const research = z.union([
  z.literal('start'),
  z.strictObject({
    /** What the research costs altogether, in pennies. */
    cost: pennies.positive(),
    /** Items that must be unlocked first. */
    after: z.array(id),
  }),
]);

/** A light that shows on the ground round it after dark. */
const light = z.strictObject({
  colour: z.string().regex(/^#[0-9a-f]{6}$/),
  /** How far it reaches, in metres. */
  radius: positive.max(20),
});

const stats = {
  /** What the Player pays to build it. */
  cost: pennies,
  /** Paid each day while it is open. */
  runningCost: pennies,
  /** The ticket price it opens with. */
  price: pennies,
  excitement: rating,
  intensity: rating,
  nausea: rating,
};

const point = z.tuple([metres, metres, metres]);

/** One animated part of a scene or a show. Movement is measured from the Ride's middle. */
const mover = z.strictObject({
  part: z.string().min(1),
  /** Places to be at certain times. It eases from each one to the next. Angles are in degrees. */
  keys: z
    .array(
      z.strictObject({
        at: z.number().nonnegative(),
        x: metres.optional(),
        y: metres.optional(),
        z: metres.optional(),
        yaw: z.number().optional(),
        pitch: z.number().optional(),
        roll: z.number().optional(),
      }),
    )
    .min(1)
    .optional(),
  /** Starts again from the first key after the last one. */
  loops: z.boolean().optional(),
  /** Passes through its keys without slowing down for each one, as anything thrown or flown does. */
  flows: z.boolean().optional(),
  /**
   * Movements that never stop. `turn` spins, `rock` swings by degrees and `slide` by metres. `glide`
   * goes steadily for that many metres and then begins again, for a pattern that repeats itself.
   */
  moves: z
    .array(
      z.strictObject({
        kind: z.enum(['turn', 'rock', 'slide', 'glide']),
        axis: z.enum(['x', 'y', 'z']),
        /** For `turn`, only the sign matters. */
        amount: z.number(),
        /** Seconds for each full movement. Any faster than this could look like flashing. */
        period: z.number().min(0.4),
        /** Starts part-way through, as a share of the period. */
        offset: z.number().optional(),
      }),
    )
    .optional(),
});

/** An animated part, which can have limbs of its own. Their places are measured from it. */
export const actorSchema = mover.extend({ limbs: z.array(mover).min(1).optional() });

export const carouselMotion = z.strictObject({
  /** Whole turns, so that every ride ends where it began. */
  turns: z.int().positive(),
  /** Seconds taken to reach full speed, and to stop again. */
  easeSeconds: positive,
  /** Height of the deck above the ground. */
  deckHeight: metres,
  rows: z
    .array(
      z.strictObject({
        radius: positive,
        seats: z.int().positive(),
        /** Turns this row to sit between the rows beside it, as a share of the gap between seats. */
        offset: z.number(),
        /** Height of the saddle above the deck, halfway through its rise and fall. */
        saddleHeight: positive,
        /** How far each seat rises and falls from the middle. */
        rise: z.number().nonnegative(),
        /** Rises for each turn of the deck. A whole number, for the same reason as `turns`. */
        risesPerTurn: z.int().nonnegative(),
        /** Which of the model's mounts it uses, in turn. Left out, it uses the first three. */
        shapes: z.array(z.int().nonnegative()).min(1).optional(),
        /** Carries people side by side on benches. Left out, they sit astride, one to a mount. */
        bench: z.strictObject({ riders: z.int().min(1).max(4), width: positive }).optional(),
        /**
         * Crests of a wave that runs round the row, so that each mount follows the one ahead over
         * it. Left out, neighbours are a third of a rise apart.
         */
        swell: z.int().positive().optional(),
        /**
         * Lifts each nose on the way up and dips it on the way down, by up to this many degrees. It
         * tilts about a pole that goes through it, this far in front of the rider. The pole is a
         * part of its own, because it stays upright.
         */
        tilt: z.strictObject({ degrees: positive.max(20), pole: positive }).optional(),
        /** The space that a mount fills, used to prove that it clears the deck and its neighbours. */
        space: z.strictObject({ below: positive, length: positive, width: positive }).optional(),
        /**
         * Wheels or balls that go along with each mount, and turn as if they rolled over the
         * ground. `ahead` and `below` are from the rider to the middle of one. `shapes` says which
         * of the model's rolls it uses, in turn from mount to mount.
         */
        rolls: z
          .array(
            z.strictObject({
              radius: positive,
              ahead: metres,
              below: positive,
              shapes: z.array(z.int().nonnegative()).min(1),
            }),
          )
          .min(1)
          .optional(),
      }),
    )
    .min(1),
});

export const pendulumMotion = z.strictObject({
  /** The largest swing from hanging straight down, in degrees. */
  maxAngle: positive.max(170),
  /** Seconds for one full swing, there and back. */
  period: positive,
  buildUpSeconds: positive,
  slowDownSeconds: positive,
  /** Height of the axle above the ground. */
  axleHeight: positive,
  /**
   * Seats fixed to the swinging part, in rows from one end to the other. `x` is along the swing,
   * and `y` is below the axle. A Ride has `rows`, a `disc` or a `cradle`.
   */
  rows: z
    .array(
      z.strictObject({
        x: metres,
        y: metres.negative(),
        seats: z.int().positive(),
        width: positive,
      }),
    )
    .min(1)
    .optional(),
  /** A ring of seats at the end of an arm, which spins as the arm swings. */
  disc: z
    .strictObject({
      /** Height of the seats from the axle, so it is below 0. */
      y: metres.negative(),
      radius: positive,
      seats: z.int().min(3),
      /** Whole turns, so that everyone gets off where they got on. Below 0 spins the other way. */
      turns: z.int(),
      /** Seconds taken to reach full spin, and to stop again. */
      easeSeconds: positive,
      faces: z.enum(['in', 'out']),
      /**
       * A floor that people board from. It is `height` above the ground at both ends of the ride,
       * and sinks by `drop` in the first `seconds`, out of the way of the swing.
       */
      floor: z.strictObject({ height: positive, drop: positive, seconds: positive }).optional(),
    })
    .optional(),
  /** A body carried on two pairs of arms, which keep it partly level as it swings. */
  cradle: z
    .strictObject({
      /** From the axle to the pins that carry it. */
      arm: positive,
      /** How level it stays: 0 tips with the arms, and 1 never tips at all. */
      level: z.number().min(0).max(1),
      /**
       * Rows of seats along the swing, measured from the pins. `faces` is in degrees, and 0 faces
       * -Z.
       */
      rows: z
        .array(
          z.strictObject({
            y: metres,
            z: metres,
            seats: z.int().positive(),
            width: positive,
            faces: z.number(),
          }),
        )
        .min(1),
      /** How far it reaches above and below the pins, with its riders. */
      above: positive,
      below: positive,
    })
    .optional(),
  /**
   * Parts of the frame that turn on the spot, such as the hands of a clock or a winch. They work up
   * to speed and slow down again with the swing.
   */
  turning: z
    .array(
      z.strictObject({
        part: z.string().min(1),
        /** Where it is, from the middle of the Ride. */
        place: point,
        axis: z.enum(['x', 'y', 'z']),
        /** Whole turns, so that it ends where it began. Below 0 turns the other way. */
        turns: z.int(),
      }),
    )
    .min(1)
    .optional(),
  /** The space the moving part needs, used to prove that it clears its frame. */
  hull: z.strictObject({ halfLength: positive, halfWidth: positive, below: positive }),
  /** Where the frame's legs stand. `z` is across the swing. */
  frame: z.strictObject({ legZ: positive, footX: positive, platformTop: metres }),
});

/** Seconds between cars setting off, and how long each one waits for its riders before that. */
const byCar = { interval: positive, boarding: positive };

export const bigWheelMotion = z.strictObject({
  ...byCar,
  /** From the axle to the pins that the cabins hang from. */
  radius: positive,
  axleHeight: positive,
  cabins: z.int().min(3),
  /** Whether the wheel stops for each cabin to load, or keeps turning slowly. */
  loading: z.enum(['stopped', 'moving']),
  /** How many shapes of cabin the model has. They are used in turn. */
  shapes: z.int().positive(),
  /** Seats in one cabin, from the pin that it hangs from. `faces` is in degrees, and 0 faces -Z. */
  seats: z.array(z.strictObject({ x: metres, y: metres, z: metres, faces: z.number() })).min(1),
  /** The space that a cabin fills, used to prove that it clears the ground and its neighbours. */
  cabin: z.strictObject({
    width: positive,
    depth: positive,
    above: z.number().nonnegative(),
    below: positive,
  }),
  /** The clear space between the wheel's two rims, which the cabins hang in. */
  gap: positive,
  /**
   * Whole turns that each cabin makes on its hook while the wheel goes round once, so that everyone
   * sees the view on every side. Below 0, they turn the other way.
   */
  spins: z.int().optional(),
  /**
   * Shares the cabins between two wheels, side by side with their axles this far apart. They turn
   * opposite ways, and load in turn. Left out, there is one wheel.
   */
  pair: z.strictObject({ apart: positive }).optional(),
  /**
   * Other parts that the wheel drives, such as cogs. Each makes this many whole turns while the
   * wheel makes one. Below 0, it turns the other way.
   */
  gears: z
    .array(z.strictObject({ x: metres, y: metres, z: metres, turns: z.int() }))
    .min(1)
    .optional(),
});

/** Something that happens after a while, takes some time, and is undone before the end. */
const later = { after: z.number().nonnegative(), seconds: positive };

export const swingMotion = z.strictObject({
  /** Whole turns, so that every ride ends where it began. */
  turns: z.int().positive(),
  /** Seconds taken to reach full speed, and to stop again. */
  easeSeconds: positive,
  /** Height of the pins that the chains hang from, while people get on. */
  ringHeight: positive,
  rows: z
    .array(
      z.strictObject({
        /** From the middle to the pins. */
        radius: positive,
        chairs: z.int().min(2),
        /** Turns this row against the others, as a share of the gap between chairs. */
        offset: z.number(),
        /** From the pin down to the seat. */
        chain: positive,
      }),
    )
    .min(1),
  /** How many shapes of chair the model has. They are used in turn. */
  shapes: z.int().positive(),
  /** One chair and the people in it. The sizes are measured from the middle of the seat. */
  chair: z.strictObject({
    riders: z.int().min(1).max(3),
    width: positive,
    above: positive,
    below: positive,
    ahead: positive,
    behind: positive,
  }),
  /** The widest that the tower is anywhere a chair could reach it, from its middle. */
  tower: z.strictObject({ radius: positive }),
  /** Height of the floor under the chairs. */
  floor: metres,
  /** Lifts the ring, chairs and all. */
  climb: z.strictObject({ ...later, height: positive }).optional(),
  /** Leans the ring over, so that the chairs rise and fall. The lean goes round `turns` times. */
  tilt: z.strictObject({ ...later, degrees: positive.max(25), turns: z.int() }).optional(),
});

/** A place to sit on a moving part, from that part's own middle. `faces` 0 looks along its -Z. */
const seatPlace = z.strictObject({ x: metres, y: metres, z: metres, faces: z.number() });
/** An upright drum of space that something fills, measured from its own middle. */
const drum = z.strictObject({
  radius: positive,
  below: z.number().nonnegative(),
  above: positive,
});
const share = z.number().positive().max(1);

export const dropTowerMotion = z.strictObject({
  /** Height of the carriage's own middle while people get on. */
  base: positive,
  /** Seats facing outwards all round the tower. Heights are measured from the carriage. */
  rings: z
    .array(z.strictObject({ radius: positive, seats: z.int().positive(), height: metres }))
    .optional(),
  /** Straight rows of seats. `z` is how far in front of the tower's middle each one is. */
  benches: z
    .array(
      z.strictObject({ z: metres, height: metres, seats: z.int().positive(), width: positive }),
    )
    .optional(),
  /** What the carriage does, in order. It is standing still between one movement and the next. */
  moves: z
    .array(
      z.discriminatedUnion('kind', [
        z.strictObject({
          kind: z.enum(['rise', 'drop']),
          /** Metres above where people get on. */
          to: z.number().nonnegative(),
          seconds: positive,
          /** The share of the time spent getting faster, and the share spent slowing down. */
          speedUp: share,
          slowDown: share,
          /** Turns that the carriage makes on the way. */
          turns: z.number().optional(),
        }),
        z.strictObject({ kind: z.literal('pause'), seconds: positive }),
        z.strictObject({
          kind: z.literal('bounce'),
          height: positive,
          times: z.int().positive(),
          /** For each bounce, up and back down. */
          seconds: positive,
          /** The height of each bounce as a share of the one before. */
          keeps: share,
        }),
      ]),
    )
    .min(1),
  /** The space that the carriage fills. `inner` is the size of the hole that the tower is in. */
  carriage: z.strictObject({
    inner: positive,
    below: z.number().nonnegative(),
    above: positive,
  }),
  /** The part of the tower that the carriage runs on. */
  tower: z.strictObject({ radius: positive, top: positive }),
  /** Other parts of the model that move to times of their own, such as a flywheel or a hammer. */
  trims: z
    .array(
      z.strictObject({
        part: z.string().min(1),
        /** Its middle or its hinge, from the Ride's own middle on the ground. */
        place: point,
        kind: z.enum(['turn', 'slide']),
        axis: z.enum(['x', 'y', 'z']),
        /** Where it has moved to at certain times, in degrees or metres, as for `thrill`. */
        keys: z.array(z.strictObject({ at: z.number().nonnegative(), to: z.number() })).min(2),
      }),
    )
    .optional(),
});

export const spinnerMotion = z.strictObject({
  /** Seconds taken to reach full speed, and to stop again. */
  easeSeconds: positive,
  /** Each stage stands and turns on the one before it. Its copies face outwards from the middle. */
  stages: z
    .array(
      z.strictObject({
        part: z.string().min(1).optional(),
        /** How many shapes of this part the model has. They are used in turn. */
        shapes: z.int().positive().optional(),
        count: z.int().positive(),
        /** How far out the copies are, or how far out their arms are hinged. */
        radius: z.number().nonnegative(),
        height: metres,
        /** Whole turns in one ride, on top of those of the stage below. Negative is clockwise. */
        turns: z.int(),
        /** Swings back and forth as well, a whole number of times, as a loose car does. */
        sway: z.strictObject({ degrees: positive.max(180), times: z.int().positive() }).optional(),
        /** Rides over hills that stay still. Copies are hinged together, edge to edge. */
        hills: z.strictObject({ count: z.int().positive(), height: positive }).optional(),
        /** Climbs this many metres once the Ride is going, and comes down again before the end. */
        lift: positive.optional(),
        /**
         * Leans over once the Ride is going, along with everything that stands on it. The lean goes
         * round `turns` times.
         */
        tilt: z.strictObject({ degrees: positive.max(30), turns: z.int() }).optional(),
        /**
         * Runs round an oval instead of a circle: two half circles, joined by two straights along X.
         * `turns` counts laps. The copies face outwards, and each swings on by `whip` degrees as it
         * comes round an end, then shakes straight again.
         */
        oval: z.strictObject({ straight: positive, whip: positive.max(90) }).optional(),
        /** Stands on the end of an arm that rises and falls. Angles are up from level. */
        arm: z
          .strictObject({
            part: z.string().min(1),
            length: positive,
            /** Half its thickness, used to prove that no two arms touch. */
            radius: positive,
            low: z.number().min(-60).max(80),
            high: z.number().min(-60).max(80),
            /** Rises in one ride. */
            rises: z.int().nonnegative(),
            /** Waves that run round the arms, which keep neighbours out of step. */
            waves: z.int(),
          })
          .optional(),
        /** The space that each copy fills, used to prove that no two of them touch. */
        space: drum.optional(),
      }),
    )
    .min(1),
  /** Seats on each copy of the last stage. */
  seats: z.array(seatPlace).min(1),
  /** What stands still: everything that turns has to keep between these, and above the floor. */
  bounds: z.strictObject({ inner: z.number().nonnegative(), outer: positive, floor: metres }),
});

export const armLifterMotion = z.strictObject({
  /** Whole turns, so that every ride ends where it began. */
  turns: z.int().positive(),
  /** Seconds taken to reach full speed, and to stop again. */
  easeSeconds: positive,
  /** Seconds for the cars to take off at the start, and to come down again before the end. */
  settleSeconds: positive,
  /** Where the arms are hinged. */
  hub: z.strictObject({ radius: positive, height: positive }),
  arms: z.strictObject({
    count: z.int().min(2),
    length: positive,
    /** Half their thickness. */
    radius: positive,
    /** Degrees up from level. */
    low: z.number().min(-60).max(80),
    high: z.number().min(-60).max(80),
  }),
  /** Times that a car nobody controls rises in one ride. */
  rises: z.int().positive(),
  /** Waves that run round the cars, which keep neighbours out of step. */
  waves: z.int(),
  /** Seconds for the Avatar to take its car all the way up. */
  leverSeconds: positive,
  /** Degrees that the cars lean in at full speed. */
  lean: z.number().min(0).max(30),
  /** How many shapes of car the model has. They are used in turn. */
  shapes: z.int().positive(),
  stance: z.enum(['sit', 'astride']),
  /** Seats in one car, from the end of its arm. The car travels along its -Z. */
  seats: z.array(seatPlace).min(1),
  /** Small parts of every car that are geared to the Ride, such as propellers and wings. */
  trims: z
    .array(
      z.strictObject({
        part: z.string().min(1),
        x: metres,
        y: metres,
        z: metres,
        kind: z.enum(['turn', 'rock']),
        axis: z.enum(['x', 'y', 'z']),
        /** Degrees each way for `rock`. For `turn`, only the sign matters. */
        amount: z.number(),
        /** Movements for each turn of the Ride. */
        perTurn: z.int().positive(),
      }),
    )
    .optional(),
  /** The space that a car fills, used to prove that it clears the ground and its neighbours. */
  car: z.strictObject({ length: positive, width: positive, below: positive, above: positive }),
  /** The top of the platform under the cars, and the radius of what stands in the middle. */
  floor: metres,
  middle: positive,
});

export const thrillMotion = z.strictObject({
  /** From the ground out to the seats, which are on the last one. */
  joints: z
    .array(
      z.strictObject({
        name: id,
        /** The joint that carries it, or `ground`. Left out, it is the one before. */
        on: id.optional(),
        part: z.string().min(1).optional(),
        /** Copies spaced evenly round the joint that carries them. */
        copies: z.int().positive().optional(),
        /** Where it is on what carries it, before it moves. */
        place: point,
        /** Degrees that it leans about its X axis, before it moves. */
        tilt: z.number().optional(),
        /** Hangs the right way up from its own axis, however it is carried. Its keys add to that. */
        hangs: z.boolean().optional(),
        kind: z.enum(['turn', 'slide']),
        axis: z.enum(['x', 'y', 'z']),
        /** Where it has moved to at certain times, in degrees or metres. It passes through smoothly. */
        keys: z.array(z.strictObject({ at: z.number().nonnegative(), to: z.number() })).optional(),
        /** Seconds that each copy is behind the one before it. */
        lag: z.number().nonnegative().optional(),
      }),
    )
    .min(1),
  seats: z.array(seatPlace).min(1),
  /** How riders hold themselves. Left out, they sit. */
  stance: z.enum(['sit', 'stand']).optional(),
  /**
   * Ropes and cables that stretch between two places. Each is a row of links, whose own length is
   * along Y. They spread apart as the cord gets longer, and slide into each other as it shrinks.
   */
  cords: z
    .array(
      z.strictObject({
        part: z.string().min(1),
        from: z.strictObject({ on: id, at: point }),
        to: z.strictObject({ on: id, at: point }),
        links: z.int().positive(),
      }),
    )
    .optional(),
  /**
   * Rounded bars of space, each fixed to a joint or to the `ground`. They prove that nothing hits
   * anything else, except that a joint may touch what it is hinged to.
   */
  bodies: z.array(z.strictObject({ on: id, from: point, to: point, radius: positive })).min(1),
});

/** A seat in a car. `faces` is in degrees, and 0 faces the way that the car goes. */
const carSeat = z.strictObject({ x: metres, y: metres, z: metres, faces: z.number() });

export const waterMotion = z.strictObject({
  ...byCar,
  boats: z.int().positive(),
  /**
   * The middle of the channel, as corners that are rounded off. `y` is the top of the water. Boats
   * wait at the first corner, which is on a straight, and end up there again.
   */
  course: z
    .array(
      z.strictObject({
        x: metres,
        y: positive,
        z: metres,
        radius: z.number().nonnegative(),
        /** Metres per second from here to the next corner. The whole lap is then made to fit. */
        speed: positive.max(15),
        /** The most that the speed may change by each second, from here to the next corner. */
        change: positive.optional(),
        /** A chain or a belt carries boats from here to the next corner. */
        lift: z.boolean().optional(),
      }),
    )
    .min(4),
  /** From the middle of the channel to its walls. */
  halfWidth: positive,
  boat: z.strictObject({
    length: positive,
    width: positive,
    /** A round boat can turn any way in its channel. */
    round: z.boolean(),
    /** How many shapes of boat the model has. They are used in turn. */
    shapes: z.int().positive(),
    /** How far it bobs up and down, in metres, and how far it rocks, in degrees. */
    bob: z.number().nonnegative().max(0.2),
    rock: z.number().nonnegative().max(8),
    /** Measured from the top of the water in the middle of the boat. */
    seats: z.array(carSeat).min(1),
  }),
  /** For boats that go where the water takes them, which is different on each trip. */
  drift: z
    .strictObject({
      /** The most whole turns in one trip, either way. */
      turns: z.int().nonnegative().max(4),
      /** How far it swings to and fro as well, in degrees. */
      sway: z.number().nonnegative().max(180),
    })
    .optional(),
  splashes: z.array(
    z.strictObject({
      /** Which corner of the course it happens at, counted from 0. */
      at: z.int().nonnegative(),
      /** How fast the water is thrown up, in metres per second. */
      strength: positive.max(9),
      drops: z.int().positive().max(80),
    }),
  ),
  /** Patches of foam that the water carries round, which show that it is moving. */
  foam: z.int().nonnegative().max(80),
  /** Things that move beside the water. Each has to be back where it began after every lap. */
  scenes: z.array(actorSchema).optional(),
  /**
   * Waves that go round and round a ring of water, the way that yaw turns, and lift the boats over
   * them. The model has a part called `swell` for the ring, with its origin in the middle of the
   * ring at the top of calm water.
   */
  swell: z
    .strictObject({
      x: metres,
      z: metres,
      /** The water is calm on both sides of the ring. */
      inner: positive,
      outer: positive,
      crests: z.int().positive().max(12),
      /** From calm water up to a crest. */
      height: positive.max(0.8),
      /** Seconds between one crest and the next at any place. */
      period: positive,
    })
    .optional(),
});

export const transportMotion = z.strictObject({
  /** Seconds between trains, at the least. A long route has more time between them. */
  interval: positive,
  boarding: positive,
  /** Whether each train stops at the station, or creeps through it. */
  loading: z.enum(['stopped', 'moving']),
  /** The most trains, or chairs. A short route has fewer. */
  trains: z.int().positive(),
  /** In metres per second. `platform` is the speed that it creeps at, where it does not stop. */
  speed: z.strictObject({ open: positive.max(15), platform: positive, change: positive }),
  /** What it runs on. The game draws this along the route, so the model is only the station. */
  track: z.strictObject({
    /**
     * `rail`, `road`, `tram` and `canal` are on the ground. `beam` and `trestle` stand on posts,
     * `cable` hangs from masts, and `air` has only beacons beside it.
     */
    kind: z.enum(['rail', 'road', 'tram', 'canal', 'beam', 'trestle', 'cable', 'air']),
    /** Height of the top of the rail, beam or cable in the station, and away from it. */
    station: positive,
    open: positive,
    /** The steepest that it climbs between the two, as metres up for each metre along. */
    slope: positive.max(0.6),
    /** The room that a train takes up either side, and above and below the track. */
    halfWidth: positive,
    above: z.number().nonnegative(),
    below: z.number().nonnegative(),
    colour: z.string().regex(/^#[0-9a-f]{6}$/),
  }),
  /** Tiles beside the Ride, in line with its platform, where the route begins and ends. */
  leaves: tile,
  returns: tile,
  /** The corners between the two, until the Player chooses others. */
  course: z.array(tile).min(1),
  limits: z.strictObject({
    corners: z.int().positive().max(24),
    /** Metres all the way round. */
    length: positive,
    /** The radius of its bends, and the tightest where there is no room for that. */
    bend: positive,
    tightest: positive,
    /** Pennies for each metre more than the usual route. */
    cost: pennies,
  }),
  /** The cars of one train, from its front. `behind` is measured from the middle of the train. */
  train: z
    .array(
      z.strictObject({
        part: z.string().min(1),
        behind: metres,
        length: positive,
        /** The distance between its wheels, which each follow the track. */
        wheelbase: z.number().nonnegative(),
        /** Hangs straight down, whatever the slope. */
        hangs: z.boolean().optional(),
      }),
    )
    .min(1),
  /** Measured from the top of the track in the middle of their car. */
  seats: z.array(carSeat.extend({ car: z.int().nonnegative() })).min(1),
  /**
   * Parts that turn as a car goes along, such as wheels, paddles and propellers. Each is measured
   * from its car, as the seats are. `radius` sets how fast it turns: once for every time round a
   * wheel of that size.
   */
  wheels: z
    .array(
      z.strictObject({
        part: z.string().min(1),
        car: z.int().nonnegative(),
        x: metres,
        y: metres,
        z: metres,
        radius: positive,
        /** `x` rolls along like a wheel, and `z` spins like a propeller. Left out, it is `x`. */
        axis: z.enum(['x', 'z']).optional(),
      }),
    )
    .optional(),
});

/** Places are measured from the middle of a car, on the ground. Cars face -Z. */
const inCar = { x: metres, y: metres, z: metres };
export const drivingMotion = z.strictObject({
  /** Height of the ground that the cars drive on. */
  floor: z.number().nonnegative(),
  /** In metres per second. */
  topSpeed: positive.max(12),
  /** Metres per second gained in each second. Slowing down is quicker. */
  acceleration: positive,
  /** Degrees that a car can turn in a second. */
  turnRate: positive,
  /** Whether a car with nobody in it stays where it is, or goes round with the others. */
  empties: z.enum(['wait', 'go']),
  car: z.strictObject({
    /** The space it takes up is round at both ends, like its bumper. */
    length: positive,
    width: positive,
    /** How many shapes of car the model has. They are used in turn. */
    shapes: z.int().positive(),
    /** Whoever sits in the first seat drives. */
    seats: z.array(z.strictObject(inCar)).min(1),
    /** Riders sit astride a saddle and hold handlebars. Left out, they sit on seats. */
    astride: z.boolean().optional(),
    /** Parts of every car that move by themselves, such as a digger's arm. Measured from the car. */
    fittings: z.array(actorSchema).optional(),
    wheels: z.array(
      z.strictObject({ part: z.string().min(1), ...inCar, radius: positive, steers: z.boolean() }),
    ),
    /** The driver's wheel, leaning back by `tilt` degrees. Its model faces +Z. */
    steering: z.strictObject({ part: z.string().min(1), ...inCar, tilt: z.number() }),
  }),
  ground: z.discriminatedUnion('kind', [
    /** A walled floor with rounded corners. Cars go anywhere on it, and stop anywhere. */
    z.strictObject({
      kind: z.literal('arena'),
      halfWidth: positive,
      halfDepth: positive,
      corner: positive,
      /** How hard cars spring apart. Left out, it is 0.75. */
      bounce: positive.max(1).optional(),
      /** How soon a push wears off. Lower is more slippery. Left out, it is 2.4. */
      fade: positive.min(0.5).optional(),
      /** Where cars wait on the first day. `faces` is in degrees, and 0 faces -Z. */
      marks: z.array(z.strictObject({ x: metres, z: metres, faces: z.number() })).min(1),
    }),
    /** A road that goes round and round. Cars finish where they began. */
    z.strictObject({
      kind: z.literal('course'),
      /** The middle of the road. Cars line up along the first side, from corner to corner. */
      corners: z.array(z.strictObject({ x: metres, z: metres, radius: positive })).min(3),
      humps: z.array(z.strictObject({ at: metres, length: positive, height: metres })).optional(),
      /** Between the edges that cars cannot cross. */
      width: positive,
      /** How much of each bend a car takes by itself, from 0 to 1. */
      guide: z.number().min(0).max(1),
      /** The first car stops `first` metres before the end of the side, `right` of the middle. */
      grid: z.strictObject({
        cars: z.int().positive(),
        first: positive,
        apart: positive,
        right: metres,
      }),
      /** Seconds kept at the end for every car to get back. */
      home: positive,
    }),
  ]),
  /** Things beside the ground that move by themselves, such as a flag or a crane. */
  actors: z.array(actorSchema).optional(),
});

/** A place on the ground: across, then towards the front. */
const flat = z.tuple([metres, metres]);
/** An upright wall between two points. It must run along the grid, so that Rides can be turned. */
const wall = z.strictObject({
  from: flat,
  to: flat,
  thick: positive.optional(),
  bottom: metres.optional(),
  top: metres.optional(),
});
/** The usual wall. Each one can say otherwise. */
const walls = { wall: z.strictObject({ thick: positive, height: positive }), walls: z.array(wall) };

export const darkRideMotion = z.strictObject({
  ...byCar,
  ...walls,
  cars: z.int().min(2),
  /** Corners of the track, in order. It is a closed loop, and cars load at the first of them. */
  track: z.array(flat).min(4),
  /** Radius of the bends, and the height of the track above the ground. */
  bend: positive,
  rail: z.number().nonnegative(),
  /** Seconds taken to reach full speed, and to stop again. */
  easeSeconds: positive,
  /** From the middle of the car, on the track. */
  seats: z.array(z.strictObject({ x: metres, y: metres, z: metres })).min(1),
  /** The space that a car fills, used to prove that it clears the walls and its neighbours. */
  car: z.strictObject({ width: positive, length: positive }),
  /** For a rough track: how far cars rise and rock, and the metres between one bump and the next. */
  bumps: z
    .strictObject({ rise: positive.max(0.2), rock: positive.max(6), every: positive })
    .optional(),
  /** Pairs of swing doors, which open for each car. `at` is in metres along the track. */
  doors: z.array(z.strictObject({ at: positive, width: positive })),
  scenes: z
    .array(
      z.strictObject({
        name,
        /** Metres along the track. The scene starts whenever a car gets to `at`. */
        at: z.number().nonnegative(),
        until: positive,
        /** The car turns to face this place while it is in the scene. */
        look: flat.optional(),
        /** Whole turns that the car makes on its way through. */
        spins: z.int().optional(),
        /** Speed in the scene, as a share of the speed between scenes. */
        pace: positive.max(1.5),
        /** Timed from the moment that a car arrives. */
        actors: z.array(actorSchema).min(1),
      }),
    )
    .min(1),
});

export const walkThroughMotion = z.strictObject({
  /** Seconds between one person going in and the next. */
  interval: positive,
  ...walls,
  /** Metres walked in a second. */
  pace: positive.max(2.5),
  /** How far to the left of the middle people keep, so that those coming back can pass. */
  lane: z.number().nonnegative(),
  /** Everywhere that people can stand. Where floors overlap, their height tells them apart. */
  floors: z
    .array(
      z.strictObject({
        from: flat,
        to: flat,
        height: metres,
        /** For a slope: the height at the far side, along one axis. */
        slope: z.strictObject({ along: z.enum(['x', 'z']), height: metres }).optional(),
        /** A floor that never stops rising and falling. */
        bobs: z
          .strictObject({
            amount: positive.max(0.2),
            period: positive.min(1),
            offset: z.number().optional(),
          })
          .optional(),
      }),
    )
    .min(1),
  /** Places that people walk between. */
  places: z.record(z.string(), point),
  /** Ways from each place to the next. Everything but a slide can be walked in both directions. */
  links: z.array(
    z.strictObject({ from: z.string(), to: z.string(), slide: z.boolean().optional() }),
  ),
  start: z.string(),
  end: z.string(),
  /** Seconds that people stop to look at something. */
  pauses: z.record(z.string(), positive).optional(),
  /** How many different walks Visitors take, and how often they choose a wrong turning. */
  variety: z.int().positive().max(200),
  wrong: z.number().min(0).max(1),
  /** Where the Avatar begins, which way it faces, and what counts as the way out. */
  avatar: z.strictObject({ start: point, faces: z.number(), out: flat, within: positive }),
  actors: z.array(actorSchema),
});

export const showMotion = z.strictObject({
  ...walls,
  /** Metres walked in a second, and between one person and the next. */
  pace: positive.max(2.5),
  spacing: positive,
  /** The audience waits in line along the beginning of the way in, led by whoever goes furthest. */
  wayIn: z.array(point).min(2),
  /** How far along the way in the head of the line stands. */
  waitsAt: positive,
  /** They finish in line along the end of the way out. */
  wayOut: z.array(point).min(2),
  /** Rows of seats. `y` is the height of the seats, and `floor` is the floor in front of them. */
  rows: z
    .array(
      z.strictObject({
        x: metres,
        y: metres,
        z: metres,
        floor: metres,
        /** In degrees. 0 faces -Z. */
        faces: z.number(),
        seats: z.int().positive(),
        /** From the middle of one seat to the next. */
        gap: positive,
        /** In degrees: how far above level the show is, seen from this row. */
        gaze: z.number().min(0).max(30).optional(),
        /** The platform that the row stands on. */
        platform: z.int().nonnegative().optional(),
      }),
    )
    .min(1),
  /** How far in front of the seats people walk along a row. */
  legroom: positive,
  /** Seconds from the moment that the last person sits until the first one stands up. */
  showSeconds: positive.min(30),
  /** Platforms that move the seats about a pivot, with limbs that ride on them. Timed like the actors. */
  platforms: z.array(z.strictObject({ pivot: point, ride: actorSchema })),
  /** The show itself, timed from the moment that everybody is in a seat. */
  actors: z.array(actorSchema).min(1),
  /** Doors and curtains, timed from the moment that the audience sets off. */
  house: z.array(actorSchema),
});

const speed = positive.max(15);
const stance = z.enum(['walk', 'stand', 'slide']);
/** Counted from the middle of the Ride, or from each rider's own lane. */
const laned = z.boolean().optional();
/** Riders bounce along the section, landing at the end of each hop. `height` is in metres. */
const hops = z.strictObject({ count: z.int().positive(), height: positive.max(1.5) }).optional();
export const routeMotion = z.strictObject({
  /** Seconds between one rider setting off and the next. */
  interval: positive,
  /**
   * Metres along X to each lane. Riders take them in this order, and the riders who fill the lanes
   * once make a group. Riders then set off only on the beat of the interval, so that everybody can
   * tell which group somebody is in. A `laned` section ends in the rider's own lane.
   */
  lanes: z.array(metres).min(2).optional(),
  /** The part that somebody slides on, if any. Its origin is the seat, and it faces -Z. */
  mat: z.string().min(1).optional(),
  /** Scenery that moves by itself for as long as the Ride runs. Anything with keys must loop. */
  actors: z.array(actorSchema).min(1).optional(),
  start: point,
  /** Riders follow these one after another. Each begins where the last one ended. */
  sections: z
    .array(
      z.discriminatedUnion('kind', [
        z.strictObject({
          kind: z.literal('line'),
          to: point,
          speed,
          endSpeed: speed,
          stance,
          laned,
          hops,
        }),
        z.strictObject({
          kind: z.literal('curve'),
          /** A smooth line through each of these in turn. */
          through: z.array(point).min(1),
          speed,
          endSpeed: speed,
          stance,
          laned,
          hops,
          /** How much longer the slowest rider takes than the quickest, as a share. */
          race: z.number().min(0).max(0.5).optional(),
        }),
        z.strictObject({
          kind: z.literal('gather'),
          /** Seconds to wait once everybody who set off together could be here. */
          seconds: z.number().nonnegative(),
          /** Seconds between one rider moving on and the next. Left out, all of them go at once. */
          apart: positive.optional(),
          stance,
        }),
        z.strictObject({
          kind: z.literal('helix'),
          /** Positive turns are to the left, seen from above. Always round the Ride's middle. */
          turns: z.number(),
          endRadius: positive,
          endHeight: metres,
          speed,
          endSpeed: speed,
          stance,
        }),
      ]),
    )
    .min(1),
});

const ride = {
  id,
  name,
  description: z.string().min(1).max(160),
  /** A file in public/models, without its extension. */
  model: id,
  size,
  /** The tallest point, in metres. */
  height: positive,
  /** The most people on it at once. */
  capacity: z.int().positive(),
  /** Seconds from setting off to stopping, for one rider. */
  duration: positive,
  ...stats,
  /** Tiles just outside the Ride, named from its corner before it is turned. */
  entrance: tile,
  exit: tile,
  /** The colour of the stand-in shown while the model loads. */
  colour: z.string().regex(/^#[0-9a-f]{6}$/),
  research,
  light: light.optional(),
  /** How much rain puts people off: 1 not at all, 0 completely. */
  inRain: z.number().min(0).max(1).optional(),
  /**
   * How far behind a rider the third-person camera follows, in metres. Left out, it is 8. A Ride
   * with a roof or a tree over its riders needs less, or they hide the Avatar.
   */
  follow: z.number().min(2).max(12).optional(),
  /**
   * The space inside a building, as two opposite corners. It is dark all day, and it is drawn only
   * for somebody who is in it. Parts whose names begin with `inside` belong to it.
   */
  interior: z
    .strictObject({
      from: point,
      to: point,
      /** From 0 for black to 1 for a well-lit room. */
      brightness: z.number().min(0).max(1),
    })
    .optional(),
};

export const rideSchema = z.discriminatedUnion('engine', [
  z.strictObject({ ...ride, engine: z.literal('carousel'), motion: carouselMotion }),
  z.strictObject({ ...ride, engine: z.literal('pendulum'), motion: pendulumMotion }),
  z.strictObject({ ...ride, engine: z.literal('route'), motion: routeMotion }),
  z.strictObject({ ...ride, engine: z.literal('big-wheel'), motion: bigWheelMotion }),
  z.strictObject({ ...ride, engine: z.literal('swing'), motion: swingMotion }),
  z.strictObject({ ...ride, engine: z.literal('drop-tower'), motion: dropTowerMotion }),
  z.strictObject({ ...ride, engine: z.literal('spinner'), motion: spinnerMotion }),
  z.strictObject({ ...ride, engine: z.literal('arm-lifter'), motion: armLifterMotion }),
  z.strictObject({ ...ride, engine: z.literal('thrill'), motion: thrillMotion }),
  z.strictObject({ ...ride, engine: z.literal('water'), motion: waterMotion }),
  z.strictObject({ ...ride, engine: z.literal('transport'), motion: transportMotion }),
  z.strictObject({ ...ride, engine: z.literal('driving'), motion: drivingMotion }),
  z.strictObject({ ...ride, engine: z.literal('dark-ride'), motion: darkRideMotion }),
  z.strictObject({ ...ride, engine: z.literal('walk-through'), motion: walkThroughMotion }),
  z.strictObject({ ...ride, engine: z.literal('show'), motion: showMotion }),
]);

/** Where people carry things. `arm` is under the left arm, and a `balloon` floats on a string. */
export const PLACES = ['hand', 'arm', 'head', 'balloon'] as const;

const product = {
  name,
  /** What each one costs the park. For a game, that is each prize. */
  cost: pennies,
  price: pennies,
  /** What a typical Visitor thinks it is worth. */
  worth: pennies,
  /** How it looks when carried. A file in public/models. */
  model: id,
  /** How much more or less people want it in each kind of weather. 1 is normal. */
  demand: z.strictObject({ sunny: positive, cloudy: positive, rainy: positive }),
  /** How many a new Stall keeps in stock. */
  stock: z.int().positive().max(200),
};
const relief = z.number().min(-100).max(100);
/** Something to eat or drink, which is held in the hand until it is gone. */
const refreshment = {
  ...product,
  /** Seconds before a Visitor has finished it. */
  lasts: positive,
  /** How many bites or sips the Avatar takes to finish it. */
  bites: z.int().min(2).max(10),
  /** How much of each need it takes away. A salty snack can add to thirst. */
  satisfies: z.strictObject({
    hunger: relief,
    thirst: relief,
    tiredness: relief.optional(),
    nausea: relief.optional(),
    toilet: relief.optional(),
  }),
  /** Extra happiness, on top of what any treat brings. */
  delight: z.number().min(0).max(20).optional(),
};
/** Something that is not needed, so only some Visitors want it. They have it all day. */
const treasure = {
  ...product,
  place: z.enum(['arm', 'head', 'balloon']),
  /** The share of Visitors who want one in normal weather. */
  appeal: z.number().min(0).max(1),
  /** For a hat that keeps the rain off whoever wears it. */
  keepsDry: z.literal(true).optional(),
};

export const productSchema = z.discriminatedUnion('kind', [
  z.strictObject({ ...refreshment, kind: z.literal('food') }),
  z.strictObject({ ...refreshment, kind: z.literal('drink') }),
  z.strictObject({ ...treasure, kind: z.literal('keepsake') }),
  /** The product is the prize. `chance` is how often a Visitor wins it, from 0 to 1. */
  z.strictObject({ ...treasure, kind: z.literal('game'), chance: positive.max(1) }),
]);

export const stallSchema = z.strictObject({
  id,
  name,
  description: z.string().min(1).max(160),
  model: id,
  size,
  height: positive,
  cost: pennies,
  runningCost: pennies,
  colour: z.string().regex(/^#[0-9a-f]{6}$/),
  serviceSeconds: positive,
  product: productSchema,
  research,
  light: light.optional(),
});

/** What a Facility does for the people who use it. */
export const facilitySchema = z.strictObject({
  id,
  name,
  description: z.string().min(1).max(160),
  model: id,
  size,
  height: positive,
  cost: pennies,
  runningCost: pennies,
  colour: z.string().regex(/^#[0-9a-f]{6}$/),
  serves: z.enum([
    ...['toilet', 'rest', 'litter', 'map', 'first-aid', 'water', 'picnic', 'cash', 'shelter'],
    ...['lockers', 'cooling', 'quiet', 'help', 'charging', 'recycling', 'spa'],
  ] as const),
  /** How many can use it at once. */
  capacity: z.int().positive(),
  /** How long each one takes. */
  seconds: positive,
  /**
   * Where people go, measured from its middle. `inside` hides them. The first person takes the
   * first place, and so on, so there are as many places as the capacity.
   */
  places: z
    .array(
      z.strictObject({
        x: metres,
        y: metres,
        z: metres,
        /** Degrees to turn round. Without it, people sit facing the path and stand facing away. */
        turn: z.number().optional(),
      }),
    )
    .min(1),
  pose: z.enum(['stand', 'sit', 'inside']),
  research,
  light: light.optional(),
});

export const scenerySchema = z.strictObject({
  id,
  name,
  description: z.string().min(1).max(160),
  model: id,
  size,
  height: positive,
  /** How far from its middle it stops people, in metres. Left out, it fills its tiles. */
  solid: positive.optional(),
  /**
   * `ground` stands in the middle of its tiles. `edge` runs along one side of a tile, as fences do.
   * `queue` stands over a queue line.
   */
  placing: z.enum(['ground', 'edge', 'queue']),
  /** True if it suits any park, so the build menu shows it there as well as with its themes. */
  anywhere: z.literal(true).optional(),
  /** For something that sends up fireworks: its colours, and what each night costs. */
  fireworks: z
    .strictObject({ cost: pennies, colours: z.array(z.string().regex(/^#[0-9a-f]{6}$/)).min(2) })
    .optional(),
  cost: pennies,
  colour: z.string().regex(/^#[0-9a-f]{6}$/),
  light: light.optional(),
});

const colour = z.string().regex(/^#[0-9a-f]{6}$/);

/** How the top of a path looks. A picture of it is drawn from these settings. */
const paving = z.strictObject({
  /**
   * Blocks in rows, long planks side by side, flat stones of uneven shapes, round cobbles, metal
   * plates with rivets in their corners, a chequerboard of glazed tiles, or raked sand with pebbles.
   */
  style: z.enum(['bricks', 'planks', 'flagstones', 'cobbles', 'plates', 'tiles', 'sand']),
  /** Rows of blocks, planks, stones, plates, tiles or ripples in each metre and a half. */
  rows: z.int().min(2).max(12),
  tones: z.array(colour).min(2),
  gaps: colour,
});

/** The character that the Player can give to an area. Every theme is data and models only. */
export const themeSchema = z.strictObject({
  id,
  name,
  description: z.string().min(1).max(160),
  /** The colour of its edges in build view. */
  colour,
  paving: z.strictObject({ path: paving, queue: paving }),
  /** The edges of its paths, and the rails and posts of its queue lines and raised paths. */
  kerb: colour,
  rail: colour,
  post: colour,
  /** Scenery that belongs to the theme. The build menu lists it together. */
  fence: id,
  lamp: id,
  scenery: z.array(id).min(8),
});

const degrees = z.number().min(-180).max(180);
export const trackPieceSchema = z.strictObject({
  kind: z.enum([
    ...['station', 'track', 'lift', 'brakes', 'close', 'launch'],
    /** Inversions, which take the train upside down. */
    ...['loop', 'corkscrew', 'barrel-roll'],
  ] as const),
  length: z.number().nonnegative().max(120),
  /**
   * Degrees turned over the whole piece. Positive is to the right. For an inversion, only the sign
   * matters: it says which side the train comes out on, or which way it rolls.
   */
  turn: degrees,
  /** The slope at the end of the piece, in degrees. Positive is up. */
  slope: z.number().min(-80).max(80),
  /** The lean at the end of the piece, in degrees. Positive is to the right. */
  bank: z.number().min(-80).max(80),
  /** For a launch only: the speed that it pushes the train to, in metres per second. */
  speed: positive.max(40).optional(),
  /** For a launch only: how hard it pushes, in m/s². Left out, it is the style's usual push. */
  push: positive.max(20).optional(),
  /** Names a scene from the Coaster's theme, which stands over or beside this piece. */
  scene: id.optional(),
});

/** Something for the train to go through or past. It belongs to one piece of track. */
export const sceneSchema = z.discriminatedUnion('kind', [
  /** Follows the track, round bends and up slopes, for the whole length of the piece. */
  z.strictObject({
    kind: z.literal('tunnel'),
    lining: z.enum(['rock', 'timbers', 'crystals', 'rings']),
    colour,
    trim: colour,
  }),
  /** One model at the middle of the piece, turned the same way as the track. */
  z.strictObject({
    kind: z.literal('model'),
    model: id,
    /** Its size in metres, across and along the track. */
    width: positive.max(30),
    length: positive.max(40),
    height: positive.max(45),
    /** How far its middle is to the right of the track. At 0, the train goes through it. */
    across: metres,
  }),
]);

/** How one Coaster looks. Its shape and its rules come from its pieces and its style. */
export const coasterThemeSchema = z.strictObject({
  /** Files in public/models. */
  car: id,
  station: id,
  track: z.strictObject({
    rails: colour,
    /** The spine, or the layers of wood under the rails. */
    body: colour,
    ties: colour,
    supports: colour,
    /** The thinner parts between the supports. */
    braces: colour,
    /** Lights along the track. */
    lights: colour,
    /** The drive of a launch, which glows. */
    launch: colour,
  }),
  scenes: z.record(id, sceneSchema),
  /** The building over an indoor Coaster. Any other Coaster leaves it out. */
  shed: z
    .strictObject({
      walls: colour,
      /** Posts and the edge of the roof. */
      trim: colour,
      roof: colour,
      /** The kind of building. Left out, it suits whatever is inside. */
      outside: z.enum(['observatory', 'terminus', 'glacier', 'arcade', 'temple']).optional(),
      /** What shines in the dark inside, and in what colours. */
      inside: z.enum(['stars', 'neon', 'lanterns', 'ice']),
      lights: z.array(colour).min(1),
      /** How light it is, from 0 for pitch black to 1. */
      brightness: z.number().min(0.02).max(1),
      /** A model that stands on the roof. */
      crown: id.optional(),
    })
    .optional(),
});

export const blueprintSchema = z.strictObject({
  id,
  name,
  description: z.string().min(1).max(160),
  /** The kind of track and train, from src/simulation/coaster/styles.ts. */
  style: z.enum([
    ...['wooden', 'steel', 'launched', 'mine', 'junior'],
    ...['inverted', 'water', 'flying', 'spinning', 'indoor'],
  ] as const),
  theme: coasterThemeSchema,
  capacity: z.int().positive(),
  ...stats,
  colour: z.string().regex(/^#[0-9a-f]{6}$/),
  pieces: z.array(trackPieceSchema).min(2),
  research,
});

const corner = z.tuple([z.int().min(0).max(63), z.int().min(0).max(63)]);
const block = { from: corner, to: corner };

/** One thing that has to be true to win. All of a scenario's goals must be met at the same time. */
export const goalSchema = z.discriminatedUnion('kind', [
  z.strictObject({ kind: z.literal('visitors'), least: z.int().min(1).max(2000) }),
  z.strictObject({
    kind: z.literal('happiness'),
    least: z.int().min(1).max(100),
    /** The fewest Visitors that count, so that one happy Visitor is not enough. */
    visitors: z.int().min(1).max(2000),
  }),
  z.strictObject({ kind: z.literal('balance'), least: pennies.positive() }),
  z.strictObject({ kind: z.literal('profit'), least: pennies.positive() }),
  z.strictObject({ kind: z.literal('loan') }),
  z.strictObject({ kind: z.literal('coaster'), excitement: rating }),
  z.strictObject({ kind: z.literal('sales'), least: pennies.positive() }),
  z.strictObject({ kind: z.literal('rides'), least: z.int().positive() }),
  z.strictObject({ kind: z.literal('zone'), pieces: z.int().positive() }),
]);

/** A park to rescue or finish, for Challenge mode. */
export const scenarioSchema = z.strictObject({
  id,
  name,
  /** Its place in the list, counting from 1. */
  order: z.int().positive(),
  difficulty: z.enum(['easy', 'medium', 'hard']),
  introduction: z.string().min(1).max(320),
  /** The time limit, in in-game months. One month is five minutes at normal speed. */
  months: z.int().min(1).max(60),
  /** Pennies in the bank at the start. */
  budget: z.int(),
  /** Pennies owed at the start. */
  loan: pennies,
  goals: z.array(goalSchema).min(1).max(4),
  /** The IDs of everything that can be built, apart from paths and scenery. */
  available: z.array(id).min(1),
  park: z.strictObject({
    seed: z.int().nonnegative(),
    isOpen: z.boolean(),
    entryPrice: pennies,
    /** Hills, hollows and lakes, made in this order. Each covers a whole block of tiles. */
    land: z.array(z.strictObject({ action: z.enum(['raise', 'lower', 'fill']), ...block })),
    zones: z.array(z.strictObject({ theme: id, ...block })),
    /** Each path runs in straight lines from corner to corner. */
    paths: z.array(
      z.strictObject({ kind: z.enum(['path', 'queue']), corners: z.array(corner).min(1) }),
    ),
    buildings: z.array(
      z.strictObject({
        kind: z.enum(['ride', 'stall', 'facility', 'scenery', 'blueprint']),
        definition: id,
        x: z.int().min(0).max(63),
        z: z.int().min(0).max(63),
        rotation: z.literal([0, 1, 2, 3]),
        isOpen: z.boolean(),
        /** Pennies. Null keeps the usual price. */
        price: pennies.nullable(),
        /** How worn it is, from 0 for new to 100. */
        wear: z.int().min(0).max(100),
      }),
    ),
    staff: z.array(z.enum(['mechanic', 'cleaner', 'entertainer'])),
    /** How dirty the paths are, from 0 for clean. */
    litter: z.int().min(0).max(5),
  }),
});

export type Goal = z.infer<typeof goalSchema>;
export type Scenario = z.infer<typeof scenarioSchema>;
export type RideDefinition = z.infer<typeof rideSchema>;
export type EngineName = RideDefinition['engine'];
export type DefinitionFor<E extends EngineName> = Extract<RideDefinition, { engine: E }>;
export type CarouselMotion = z.infer<typeof carouselMotion>;
export type PendulumMotion = z.infer<typeof pendulumMotion>;
export type RouteMotion = z.infer<typeof routeMotion>;
export type DrivingMotion = z.infer<typeof drivingMotion>;
export type Actor = z.infer<typeof actorSchema>;
export type StallDefinition = z.infer<typeof stallSchema>;
export type FacilityDefinition = z.infer<typeof facilitySchema>;
export type Product = z.infer<typeof productSchema>;
export type Place = (typeof PLACES)[number];
export type Theme = z.infer<typeof themeSchema>;
export type Paving = z.infer<typeof paving>;
export type SceneryDefinition = z.infer<typeof scenerySchema>;
export type Blueprint = z.infer<typeof blueprintSchema>;
export type CoasterTheme = z.infer<typeof coasterThemeSchema>;
export type Scene = z.infer<typeof sceneSchema>;
export type TrackPiece = z.infer<typeof trackPieceSchema>;
export type Research = z.infer<typeof research>;
export type Light = z.infer<typeof light>;
