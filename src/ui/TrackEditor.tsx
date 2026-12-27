import type { ParkSession } from '../session/park-session.ts';
import { nameOf, trackOf } from '../simulation/building/objects.ts';
import { withClosedCircuit } from '../simulation/commands.ts';
import { isInversion } from '../simulation/coaster/inversions.ts';
import { LIMITS } from '../simulation/coaster/limits.ts';
import { trackFigures } from '../simulation/coaster/pieces.ts';
import { brakesName, styleOf } from '../simulation/coaster/styles.ts';
import type { CoasterStyle } from '../simulation/coaster/styles.ts';
import type { TrackPiece } from '../simulation/content/schema.ts';
import { formatMoney } from '../simulation/money.ts';
import { lockReason, pieceId } from '../simulation/research.ts';
import { LEVEL_TRACK, useGame } from '../stores/game.ts';
import { TestRun } from './SelectionPanel.tsx';
import { StartBuilding } from './StartBuilding.tsx';
import { Choice, Figure, Slider } from './fields.tsx';
import { Keys } from './Keys.tsx';

const KINDS = [
  { kind: 'track', name: 'Track' },
  { kind: 'lift', name: 'Lift hill' },
  { kind: 'brakes', name: 'Brakes' },
  { kind: 'launch', name: 'Launch' },
  { kind: 'loop', name: 'Loop' },
  { kind: 'corkscrew', name: 'Corkscrew' },
  { kind: 'barrel-roll', name: 'Barrel roll' },
] as const;
const TURNS = [
  { turn: -90, name: '↰ 90°', label: 'Left 90 degrees' },
  { turn: -45, name: '↖ 45°', label: 'Left 45 degrees' },
  { turn: 0, name: '↑', label: 'Straight on' },
  { turn: 45, name: '↗ 45°', label: 'Right 45 degrees' },
  { turn: 90, name: '↱ 90°', label: 'Right 90 degrees' },
] as const;
/** Metres of track for each degree, which keeps curves above the tightest radius allowed. */
const METRES_PER_DEGREE = 0.2;

/** Turns the piece on offer into another kind, and keeps what still makes sense. */
function ofKind(piece: TrackPiece, kind: TrackPiece['kind']): TrackPiece {
  if (isInversion(kind)) {
    // A small one, which most trains are fast enough for.
    const usual = Math.round(LIMITS.pieceLength[kind].least * 1.05);
    const length = kind === piece.kind ? piece.length : usual;
    return { kind, length, turn: piece.turn < 0 ? -45 : 45, slope: 0, bank: 0 };
  }
  const { length, turn, slope, bank } = isInversion(piece.kind) ? LEVEL_TRACK : piece;
  return kind === 'launch'
    ? { kind, length, turn, slope, bank, speed: piece.speed ?? LIMITS.launchSpeed.usual }
    : { kind, length, turn, slope, bank };
}

const slopeText = (slope: number) =>
  slope === 0 ? 'Level' : `${Math.abs(slope)}° ${slope > 0 ? 'up' : 'down'}`;
const bankText = (bank: number) =>
  bank === 0 ? 'Flat' : `${Math.abs(bank)}° ${bank > 0 ? 'right' : 'left'}`;

/** Builds a Coaster one piece at a time, starting from its station. */
export function TrackEditor({ session }: { readonly session: ParkSession }) {
  const editing = useGame((state) => state.editing);
  const coaster = useGame(({ layout }) => layout?.objects.find(({ id }) => id === editing));
  const next = useGame((state) => state.nextPiece);
  const refusal = useGame((state) => state.refusal);
  const cost = useGame((state) => state.previewCost);
  const land = useGame(({ layout }) => layout?.land);
  const plots = useGame(({ layout }) => layout?.plots);
  const mode = useGame(({ layout }) => layout?.mode ?? 'sandbox');
  const research = useGame(({ live }) => live?.research);
  if (coaster?.kind !== 'coaster' || !land || !plots || !research) return null;

  const isClosed = coaster.pieces.at(-1)?.kind === 'close';
  const canClose = !isClosed && typeof withClosedCircuit(coaster, land, plots) !== 'string';
  const {
    length,
    height,
    cost: total,
    runningCost,
  } = trackFigures(trackOf(coaster), coaster.pieces, styleOf(coaster.style));
  const { without }: CoasterStyle = styleOf(coaster.style);
  const inversion = isInversion(next.kind);
  const change = (part: Partial<TrackPiece>) =>
    useGame.setState({ nextPiece: { ...next, ...part } });

  return (
    <section className="card side" aria-label={`Track of ${nameOf(coaster)}`}>
      <div className="row spread">
        <h2>{nameOf(coaster)}</h2>
        <button
          type="button"
          className="quiet"
          onClick={() => useGame.setState({ editing: undefined })}
        >
          Done
        </button>
      </div>
      <dl className="figures">
        <Figure name="Length" value={`${Math.round(length)} m`} />
        <Figure name="Height" value={`${Math.round(height)} m`} />
        <Figure name="Price so far" value={formatMoney(total)} />
        <Figure name="Running cost" value={`${formatMoney(runningCost)} a day`} />
      </dl>
      <StartBuilding session={session} coaster={coaster} />
      {isClosed ? (
        <>
          <p>The circuit is closed. Remove the last piece to change the track.</p>
          <TestRun session={session} object={coaster} />
        </>
      ) : (
        <>
          <Choice label="Piece">
            {KINDS.filter(({ kind }) => !without?.includes(kind)).map(({ kind, name }) => {
              const locked = lockReason({ mode, research }, pieceId({ kind }));
              return (
                <button
                  key={kind}
                  type="button"
                  disabled={locked !== undefined}
                  title={locked}
                  aria-pressed={next.kind === kind}
                  onClick={() => useGame.setState({ nextPiece: ofKind(next, kind) })}
                >
                  {kind === 'brakes' ? brakesName(coaster.style) : name}
                </button>
              );
            })}
          </Choice>
          {inversion ? (
            <InversionFields piece={next} change={change} />
          ) : (
            <>
              {next.kind === 'launch' && (
                <Slider
                  label="Launch speed"
                  text={speedText(next.speed ?? LIMITS.launchSpeed.usual)}
                  value={next.speed ?? LIMITS.launchSpeed.usual}
                  min={LIMITS.launchSpeed.least}
                  max={LIMITS.launchSpeed.most}
                  step={1}
                  onChange={(speed) => change({ speed })}
                />
              )}
              <Choice label="Direction">
                {TURNS.map(({ turn, name, label }) => (
                  <button
                    key={turn}
                    type="button"
                    aria-label={label}
                    aria-pressed={next.turn === turn}
                    onClick={() =>
                      change({
                        turn,
                        length: Math.max(next.length, Math.abs(turn) * METRES_PER_DEGREE),
                      })
                    }
                  >
                    {name}
                  </button>
                ))}
              </Choice>
              <Slider
                label="Length"
                text={`${next.length} m`}
                value={next.length}
                min={3}
                max={30}
                step={1}
                onChange={(value) => change({ length: value })}
              />
              <Slider
                label="Slope at the end"
                text={slopeText(next.slope)}
                value={next.slope}
                min={-60}
                max={60}
                step={5}
                onChange={(value) => change({ slope: value })}
              />
              <Slider
                label="Banking at the end"
                text={bankText(next.bank)}
                value={next.bank}
                min={-60}
                max={60}
                step={5}
                onChange={(value) => change({ bank: value })}
              />
            </>
          )}
          {coaster.test && <TestRun session={session} object={coaster} />}
          <p data-testid="placement" className={refusal ? 'refusal' : 'allowed'}>
            <span aria-hidden="true">{refusal ? '✕' : '✓'}</span>{' '}
            {refusal ?? `This piece costs ${formatMoney(cost ?? 0)}.`}
          </p>
          <div className="row">
            <button type="button" className="primary" onClick={() => void session.addNextPiece()}>
              Add piece <Keys of="act" />
            </button>
            <button type="button" onClick={() => useGame.setState({ nextPiece: LEVEL_TRACK })}>
              Reset
            </button>
          </div>
          {canClose && (
            <div className="offer" role="status">
              <p>The track can now reach the station.</p>
              <button
                type="button"
                className="primary"
                onClick={() => void session.send({ type: 'closeCircuit', id: coaster.id })}
              >
                Close the circuit
              </button>
            </div>
          )}
        </>
      )}
      <button
        type="button"
        onClick={() => void session.send({ type: 'removePiece', id: coaster.id })}
      >
        Remove last piece <Keys of="remove" />
      </button>
    </section>
  );
}

const speedText = (speed: number) => `${Math.round(speed * 3.6)} km/h`;

/** An inversion always ends as it began, so only its size and its side can be chosen. */
function InversionFields({
  piece,
  change,
}: {
  readonly piece: TrackPiece;
  readonly change: (part: Partial<TrackPiece>) => void;
}) {
  if (!isInversion(piece.kind)) return null;
  const { least, most } = LIMITS.pieceLength[piece.kind];
  return (
    <>
      <Choice label={piece.kind === 'loop' ? 'Comes out on the' : 'Rolls to the'}>
        {([-45, 45] as const).map((turn) => (
          <button
            key={turn}
            type="button"
            aria-pressed={piece.turn === turn}
            onClick={() => change({ turn })}
          >
            {turn < 0 ? 'Left' : 'Right'}
          </button>
        ))}
      </Choice>
      <Slider
        label="Length"
        text={`${piece.length} m`}
        value={piece.length}
        min={least}
        max={most}
        step={1}
        onChange={(length) => change({ length })}
      />
      <p className="help">
        It must start from level track. A longer piece is taller, and the train must be faster to
        get round it.
      </p>
    </>
  );
}
