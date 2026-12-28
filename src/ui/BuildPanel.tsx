import { Fragment, useState } from 'react';
import type { ParkSession } from '../session/park-session.ts';
import { LAND_COST, PATH_COST, WATER_COST } from '../simulation/commands.ts';
import type { CoasterDesign } from '../simulation/building/objects.ts';
import { designFigures } from '../simulation/coaster/design.ts';
import { COASTER_STYLES, styleOf } from '../simulation/coaster/styles.ts';
import type { CoasterStyleName } from '../simulation/coaster/styles.ts';
import {
  BLUEPRINTS,
  FACILITIES,
  RIDES,
  SCENERY,
  STALLS,
  THEMES,
  blueprint,
} from '../simulation/content/catalogue.ts';
import type { SceneryDefinition } from '../simulation/content/schema.ts';
import { LEVEL_HEIGHT, turned } from '../simulation/grid.ts';
import { formatMoney } from '../simulation/money.ts';
import { buildLock } from '../simulation/research.ts';
import type { SavedBlueprint } from '../storage/blueprints.ts';
import { readBlueprints, useBlueprints } from '../stores/blueprints.ts';
import { levelLimits, useGame } from '../stores/game.ts';
import type { Tool } from '../stores/game.ts';
import { DeleteBlueprintDialog, RenameBlueprintDialog, sizeText } from './BlueprintDialogs.tsx';
import { useInput } from '../stores/input.ts';
import { DesignPicture, Picture } from './Picture.tsx';
import { MovablePanel } from './MovablePanel.tsx';
import { Keys } from './Keys.tsx';

/** What a menu can choose. Each of these has a picture. */
type Choice = Extract<Tool, { kind: 'place' | 'land' | 'zone' }>;

interface Entry {
  readonly tool: Choice;
  readonly name: string;
  readonly description: string;
  readonly price: string;
  /** For the drawing of a track that has no photograph. */
  readonly colour: string;
  /** The track of a Coaster, for its size. */
  readonly design?: Pick<CoasterDesign, 'pieces' | 'style'>;
  /** Set for a Blueprint that the Player saved, which can be renamed and deleted. */
  readonly saved?: SavedBlueprint;
  /** The heading to list it under, in a menu that has headings. */
  readonly group?: string;
}

interface Listed {
  readonly id: string;
  readonly name: string;
  readonly description: string;
  readonly cost: number;
  readonly colour: string;
}
const entry =
  (kind: 'ride' | 'stall' | 'facility' | 'scenery' | 'blueprint') =>
  ({ id, name, description, cost, colour }: Listed): Entry => ({
    tool: { kind: 'place', item: { kind, definition: id } },
    name,
    description,
    price: formatMoney(cost),
    colour,
  });

const savedEntry = (saved: SavedBlueprint): Entry => {
  const { design } = saved;
  return {
    tool: { kind: 'place', item: { kind: 'saved-blueprint', design } },
    name: design.name,
    description: `Your own Blueprint. ${styleOf(design.style).name}.`,
    price: formatMoney(designFigures(design).cost),
    colour: blueprint(design.theme).colour,
    design,
    saved,
    group: 'Your Blueprints',
  };
};

const eachLevel = `${formatMoney(LAND_COST)} a level`;
const eachTile = `${formatMoney(WATER_COST)} a tile`;
const land = (
  action: Extract<Tool, { kind: 'land' }>['action'],
  name: string,
  description: string,
  price: string,
  colour: string,
): Entry => ({ tool: { kind: 'land', action }, name, description, price, colour });
const LAND: readonly Entry[] = [
  land('raise', 'Raise land', 'Drag to lift the ground by one level.', eachLevel, '#7f9a63'),
  land('lower', 'Lower land', 'Drag to dig the ground down by one level.', eachLevel, '#8a6a45'),
  land('flatten', 'Flatten land', 'Drag to match the first tile.', eachLevel, '#a9b98d'),
  land('lake', 'Add a lake', 'Drag over flat ground to flood it.', eachTile, '#4a94b8'),
  land('fill', 'Fill in a lake', 'Drag over water to dry it out.', eachTile, '#b9a47c'),
];

const styles = Object.entries(COASTER_STYLES) as [
  CoasterStyleName,
  (typeof COASTER_STYLES)[CoasterStyleName],
][];

const zone = (theme: string | null, name: string, description: string, colour: string): Entry => ({
  tool: { kind: 'zone', theme },
  name,
  description,
  price: 'Free',
  colour,
});
const zones = (): Entry[] => [
  ...THEMES.map(({ id, name, description, colour }) =>
    zone(id, `${name} zone`, `Drag over an area. ${description}`, colour),
  ),
  zone(null, 'Clear zone', 'Drag over an area to make it plain again.', '#c9b592'),
];

/**
 * Scenery that suits anywhere, and then the scenery of each theme together. A piece that several
 * themes share is listed with each of them.
 */
function scenery(): Entry[] {
  const themed = THEMES.map(({ name, fence, lamp, scenery: others }) => ({
    group: name,
    ids: new Set([fence, lamp, ...others]),
  }));
  const listed = (group: string, isIn: (definition: SceneryDefinition) => boolean): Entry[] =>
    SCENERY.filter(isIn).map((definition) => ({ ...entry('scenery')(definition), group }));
  return [
    ...listed(
      'Anywhere',
      ({ id, anywhere }) => anywhere === true || !themed.some(({ ids }) => ids.has(id)),
    ),
    ...themed.flatMap(({ group, ids }) => listed(group, ({ id }) => ids.has(id))),
  ];
}

/** Read when it is opened, so a new definition appears here by itself. */
const MENUS = {
  Land: () => LAND,
  Rides: () => RIDES.map(entry('ride')),
  Coasters: () => [
    ...styles.map(([style, { name, pennies }]): Entry => ({
      tool: { kind: 'place', item: { kind: 'new-coaster', style } },
      group: 'Build your own',
      name,
      description: 'Choose a start building, then add track, turns and loops.',
      price: `${formatMoney(pennies.train + pennies.station + pennies.perMetre * 18)}+`,
      colour: '#c99a5b',
    })),
    ...useBlueprints.getState().saved.map(savedEntry),
    ...BLUEPRINTS.map((blueprint) => ({
      ...entry('blueprint')(blueprint),
      design: blueprint,
      group: 'Ready to build',
    })),
  ],
  Stalls: () => STALLS.map(entry('stall')),
  Facilities: () => FACILITIES.map(entry('facility')),
  Scenery: scenery,
  Zones: zones,
} as const;
type Menu = keyof typeof MENUS;

/** A longer menu than this has a box to search it with. */
const EASY_TO_SCAN = 9;

/** The entries under each heading, in the order that the headings first appear. */
function groupsOf(entries: readonly Entry[]): [string, Entry[]][] {
  const groups = new Map<string, Entry[]>();
  for (const each of entries) {
    const { group = '' } = each;
    groups.set(group, [...(groups.get(group) ?? []), each]);
  }
  return [...groups];
}

const isSame = (a: Tool, b: Tool) => JSON.stringify(a) === JSON.stringify(b);

export function BuildPanel({ session }: { readonly session: ParkSession }) {
  const tool = useGame((state) => state.tool);
  const editing = useGame((state) => state.editing);
  const canUndo = useGame((state) => state.layout?.canUndo ?? false);
  const canRedo = useGame((state) => state.layout?.canRedo ?? false);
  const mode = useGame((state) => state.layout?.mode ?? 'sandbox');
  const research = useGame((state) => state.live?.research);
  const [menu, setMenu] = useState<Menu>();
  const [search, setSearch] = useState('');
  const [dialog, setDialog] = useState<{ do: 'rename' | 'delete'; to: SavedBlueprint }>();
  // Read for its changes, because the menu asks the store itself.
  useBlueprints(({ saved }) => saved);
  const choose = (next: Tool) => {
    setMenu(undefined);
    // A height that suits a tunnel would only be refused for a Ride.
    const { least, most } = levelLimits(next);
    const level = Math.min(most, Math.max(least, useGame.getState().level));
    useGame.setState({ tool: next, level, editing: undefined });
  };
  const lockOf = ({ tool: next }: Entry) =>
    next.kind === 'place' && research ? buildLock({ mode, research }, next.item) : undefined;
  // A scenario leaves most things out, and a long list of them would only be in the way.
  const isListed = (each: Entry) => mode !== 'challenge' || each.saved || !lockOf(each);
  const found = menu
    ? MENUS[menu]().filter(
        (each) => isListed(each) && each.name.toLowerCase().includes(search.trim().toLowerCase()),
      )
    : [];
  const isPath = (path: 'path' | 'queue') => tool.kind === 'path' && tool.path === path;

  return (
    <section className="build" aria-label="Build menu">
      {menu && (
        <div className="card catalogue" id="catalogue">
          <div className="row spread">
            <h2>{menu}</h2>
            {MENUS[menu]().length > EASY_TO_SCAN && (
              <input
                type="search"
                aria-label={`Find in ${menu.toLowerCase()}`}
                placeholder="Find by name"
                value={search}
                onChange={(event) => setSearch(event.currentTarget.value)}
              />
            )}
            <button type="button" className="quiet" onClick={() => setMenu(undefined)}>
              Close {menu.toLowerCase()}
            </button>
          </div>
          {groupsOf(found).map(([group, choices]) => (
            <Fragment key={group}>
              {group && <h3>{group}</h3>}
              <ul className="choices">
                {choices.map((choice) => {
                  const locked = lockOf(choice);
                  return (
                    <li key={choice.saved?.id ?? choice.name}>
                      <button
                        type="button"
                        className="choice"
                        disabled={locked !== undefined}
                        aria-pressed={isSame(tool, choice.tool)}
                        onClick={(event) => {
                          choose(choice.tool);
                          // The keyboard goes back to the park, ready to aim.
                          event.currentTarget.blur();
                        }}
                      >
                        {choice.saved ? (
                          <DesignPicture design={choice.saved.design} colour={choice.colour} />
                        ) : (
                          <Picture of={choice.tool} />
                        )}
                        <strong>{choice.name}</strong>
                        <span className="cost">{locked ? 'Locked' : choice.price}</span>
                        <span className="help">
                          {locked ?? choice.description}
                          {choice.design && ` ${sizeText(designFigures(choice.design))}.`}
                        </span>
                      </button>
                      {choice.saved && (
                        <div className="row corner">
                          {(['rename', 'delete'] as const).map((action) => (
                            <button
                              key={action}
                              type="button"
                              className={action === 'delete' ? 'small danger' : 'small'}
                              aria-label={`${action === 'delete' ? 'Delete' : 'Rename'} ${choice.name}`}
                              onClick={() =>
                                choice.saved && setDialog({ do: action, to: choice.saved })
                              }
                            >
                              {action === 'delete' ? 'Delete' : 'Rename'}
                            </button>
                          ))}
                        </div>
                      )}
                    </li>
                  );
                })}
              </ul>
            </Fragment>
          ))}
          {found.length === 0 && (
            <p className="help">
              {search ? 'Nothing here has that name.' : 'This scenario does not include any.'}
            </p>
          )}
        </div>
      )}
      {dialog?.do === 'rename' && (
        <RenameBlueprintDialog blueprint={dialog.to} onClose={() => setDialog(undefined)} />
      )}
      {dialog?.do === 'delete' && (
        <DeleteBlueprintDialog blueprint={dialog.to} onClose={() => setDialog(undefined)} />
      )}
      <CursorPlace />
      <Preview session={session} />
      <MovablePanel name="build" className="card toolbar">
        <div className="tool-groups">
          <div role="group" aria-label="Tools" className="segments">
            <button
              type="button"
              aria-pressed={tool.kind === 'select' && editing === undefined}
              onClick={() => choose({ kind: 'select' })}
            >
              Select
            </button>
            <button
              type="button"
              aria-pressed={isPath('path')}
              onClick={() => choose({ kind: 'path', path: 'path' })}
            >
              Path
            </button>
            <button
              type="button"
              aria-pressed={isPath('queue')}
              onClick={() => choose({ kind: 'path', path: 'queue' })}
            >
              Queue line
            </button>
            {(['bridge', 'underpass'] as const).map((over) => (
              <button
                key={over}
                type="button"
                aria-pressed={tool.kind === 'crossing' && tool.over === over}
                onClick={() => choose({ kind: 'crossing', over })}
              >
                {over === 'bridge' ? 'Bridge' : 'Underpass'}
              </button>
            ))}
            <button
              type="button"
              aria-pressed={tool.kind === 'erase'}
              onClick={() => choose({ kind: 'erase' })}
            >
              Remove path
            </button>
          </div>
          <div role="group" aria-label="Things to build" className="segments">
            {(Object.keys(MENUS) as Menu[]).map((name) => (
              <button
                key={name}
                type="button"
                aria-expanded={menu === name}
                aria-controls="catalogue"
                onClick={() => {
                  if (name === 'Coasters') void readBlueprints();
                  setSearch('');
                  setMenu(menu === name ? undefined : name);
                }}
              >
                {name}
              </button>
            ))}
          </div>
          <div role="group" aria-label="Changes" className="segments">
            <button
              type="button"
              disabled={!canUndo}
              title="Ctrl+Z"
              onClick={() => void session.send({ type: 'undo' })}
            >
              Undo
            </button>
            <button
              type="button"
              disabled={!canRedo}
              title="Ctrl+Y"
              onClick={() => void session.send({ type: 'redo' })}
            >
              Redo
            </button>
          </div>
        </div>
      </MovablePanel>
    </section>
  );
}

/** What a finger does, for Players who have no mouse. */
function touchHelpFor(tool: Tool): string {
  if (tool.kind === 'move' || tool.kind === 'place') {
    const isSmall =
      tool.kind === 'place' && (tool.item.kind === 'scenery' || tool.item.kind === 'facility');
    return isSmall
      ? 'Tap to build one, or drag to build many.'
      : 'Tap or drag to choose the place. Then press Build here.';
  }
  return helpFor(tool).replace('Click', 'Tap');
}

function helpFor(tool: Tool): string {
  switch (tool.kind) {
    case 'path':
      return `Drag to draw a line. ${formatMoney(PATH_COST)} for each tile.`;
    case 'crossing':
      return tool.over === 'bridge'
        ? 'Drag from one side of a track to the other. The bridge makes its own slopes.'
        : 'Drag from one side of a track to the other. The underpass makes its own slopes.';
    case 'avatar':
      return 'Click where you want to start exploring.';
    case 'erase':
      return 'Drag over the paths to remove.';
    case 'move':
      return 'Click where it should go.';
    case 'land':
      return 'Click a tile, or drag over an area.';
    case 'zone':
      return tool.theme === null
        ? 'Drag over the zones to clear.'
        : 'Drag over an area. Its paths, kerbs and railings change to match.';
    case 'area':
      return 'Drag over the area that they should work in.';
    case 'place':
      return tool.item.kind === 'scenery' || tool.item.kind === 'facility'
        ? 'Click to build one, or drag to build many. Hold Shift to fill an area.'
        : 'Click to build it here.';
    // Each of these has a panel of its own.
    case 'route':
    case 'select':
      return '';
  }
}

/** How to use the tool from the keyboard, shown only to somebody who does. */
function KeyboardHelp({ tool }: { readonly tool: Tool }) {
  const isSingle =
    tool.kind === 'move' ||
    tool.kind === 'avatar' ||
    (tool.kind === 'place' && tool.item.kind !== 'scenery' && tool.item.kind !== 'facility');
  if (isSingle) {
    return (
      <p className="help">
        <Keys of="act" /> Build it here
      </p>
    );
  }
  return (
    <p className="help">
      {tool.kind === 'place' ? (
        <>
          <Keys of="act" /> Build one <kbd>Shift</kbd> + <Keys of="act" /> Start a row{' '}
          <Keys of="area" /> Start an area
        </>
      ) : (
        <>
          <Keys of="act" /> Start, then again to finish
        </>
      )}
    </p>
  );
}

/** Where the keyboard cursor is. It is announced as well, so screen readers skip this one. */
function CursorPlace() {
  const cursor = useGame((state) => state.cursor);
  if (!cursor) return null;
  return (
    <p className="card cursor-place" data-testid="cursor" aria-hidden="true">
      {cursor}
    </p>
  );
}

/** What the current tool will do, what it costs, and why it cannot be done here. */
function Preview({ session }: { readonly session: ParkSession }) {
  const tool = useGame((state) => state.tool);
  const refusal = useGame((state) => state.refusal);
  const cost = useGame((state) => state.previewCost);
  const cursor = useGame((state) => state.cursor);
  const level = useGame((state) => state.level);
  const rotation = useGame((state) => state.rotation);
  const keepLevel = useGame((state) => state.keepLevel);
  const isTouch = useInput((state) => state.device === 'touch');
  if (tool.kind === 'select' || tool.kind === 'route') return null;
  const isObject = tool.kind === 'place' || tool.kind === 'move';
  const { least, most } = levelLimits(tool);
  const metres = Math.abs(level) * LEVEL_HEIGHT;
  const height = level === 0 ? 'On the ground' : level > 0 ? `${metres} m up` : `${metres} m down`;
  return (
    <div className="card preview">
      {/* The sign and the words say the same as the colours in the 3D view. */}
      <p data-testid="placement" className={refusal ? 'refusal' : 'allowed'}>
        <span aria-hidden="true">{refusal ? '✕' : '✓'}</span>{' '}
        {refusal ?? (isTouch ? touchHelpFor(tool) : helpFor(tool))}
        {!refusal && cost !== undefined && cost > 0 && <strong> {formatMoney(cost)}</strong>}
      </p>
      {cursor && <KeyboardHelp tool={tool} />}
      <div className="row">
        {isObject && isTouch && (
          <button
            type="button"
            className="primary"
            disabled={refusal !== undefined}
            onClick={() => session.build.confirm()}
          >
            {tool.kind === 'move' ? 'Move it here' : 'Build here'}
          </button>
        )}
        {isObject && (
          <button type="button" onClick={() => useGame.setState({ rotation: turned(rotation, 1) })}>
            Rotate <Keys of="rotate" />
          </button>
        )}
        {(isObject || tool.kind === 'path') && (
          <div role="group" aria-label="Height" className="segments">
            <button
              type="button"
              aria-label="Lower"
              disabled={level === least}
              onClick={() => useGame.setState({ level: level - 1 })}
            >
              −
            </button>
            <output aria-label="Height above the ground">{height}</output>
            <button
              type="button"
              aria-label="Higher"
              disabled={level === most}
              onClick={() => useGame.setState({ level: level + 1 })}
            >
              +
            </button>
          </div>
        )}
        {tool.kind === 'path' && (
          <label className="tick">
            <input
              type="checkbox"
              checked={keepLevel}
              onChange={(event) => useGame.setState({ keepLevel: event.currentTarget.checked })}
            />
            Keep level, for bridges and tunnels
          </label>
        )}
        <button type="button" onClick={() => session.build.cancel()}>
          Stop {!isTouch && <kbd>Esc</kbd>}
        </button>
      </div>
    </div>
  );
}
