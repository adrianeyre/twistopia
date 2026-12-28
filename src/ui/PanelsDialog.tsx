import { useGame } from '../stores/game.ts';
import { useInput } from '../stores/input.ts';
import { PANELS, PANEL_NAMES, usePanels } from '../stores/panels.ts';
import type { PanelName, PanelPlace } from '../stores/panels.ts';
import { Done, Modal } from './Modal.tsx';

const SPOTS: readonly { readonly name: string; readonly place: PanelPlace }[] = [
  { name: 'Top left', place: { x: 0, y: 0 } },
  { name: 'Top middle', place: { x: 0.5, y: 0 } },
  { name: 'Top right', place: { x: 1, y: 0 } },
  { name: 'Middle left', place: { x: 0, y: 0.5 } },
  { name: 'Middle right', place: { x: 1, y: 0.5 } },
  { name: 'Bottom left', place: { x: 0, y: 1 } },
  { name: 'Bottom middle', place: { x: 0.5, y: 1 } },
  { name: 'Bottom right', place: { x: 1, y: 1 } },
];
const USUAL = 'Usual place';
const OWN = 'Where you put it';

/** Shows, hides and places the groups of buttons, for everybody who cannot or will not drag. */
export function PanelsDialog({ onClose }: { readonly onClose: () => void }) {
  const { hidden, places, setHidden, move, reset } = usePanels();
  const isTouch = useInput((state) => state.device === 'touch');
  const isChallenge = useGame((state) => state.live?.challenge != null);
  const isThere = (name: PanelName) =>
    name === 'camera' ? isTouch : name === 'goals' ? isChallenge : true;
  const spotOf = (name: PanelName) => {
    const place = places[name];
    if (!place) return USUAL;
    return SPOTS.find((spot) => spot.place.x === place.x && spot.place.y === place.y)?.name ?? OWN;
  };
  return (
    <Modal
      title="Panels"
      onClose={onClose}
      footer={
        <>
          <button type="button" onClick={reset}>
            Put everything back
          </button>
          <Done onClose={onClose} />
        </>
      }
    >
      <p className="help">
        Choose which buttons to see while you play. Drag a panel by its dots to move it, or choose a
        place for it here. This browser remembers your choices for every park.
      </p>
      <ul className="rows halves">
        {PANEL_NAMES.filter(isThere).map((name) => {
          const spot = spotOf(name);
          return (
            <li key={name}>
              <label className="tick">
                <input
                  type="checkbox"
                  checked={!hidden.includes(name)}
                  onChange={(event) => setHidden(name, !event.currentTarget.checked)}
                />
                {PANELS[name]}
              </label>
              <select
                aria-label={`Place of ${PANELS[name]}`}
                value={spot}
                onChange={({ currentTarget: { value } }) => {
                  if (value !== OWN) move(name, SPOTS.find((each) => each.name === value)?.place);
                }}
              >
                <option>{USUAL}</option>
                {spot === OWN && <option>{OWN}</option>}
                {SPOTS.map((each) => (
                  <option key={each.name}>{each.name}</option>
                ))}
              </select>
            </li>
          );
        })}
      </ul>
    </Modal>
  );
}
